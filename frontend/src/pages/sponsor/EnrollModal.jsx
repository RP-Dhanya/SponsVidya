import { useEffect, useState } from 'react';
import { Check, CircleCheck } from 'lucide-react';
import { Alert, Button, Field, Input, Modal } from '../../components/ui';
import { StudentStatusBadge } from '../../components/verification';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { api } from '../../lib/api';
import { COLLEGE, NEEDS, NEED_LABEL, isFullyVerified } from '../../lib/constants';
import { cx, fullName, normalize } from '../../lib/utils';
import { hasErrors, isEmail, isPhone } from '../../lib/validation';

// Sponsor enrolls support for one student, identified by name + college register number.
// The college scholarship cell then contacts the sponsor offline.
export default function EnrollModal({ open, onClose, sponsor, student: preselected }) {
  const { sponsorToken } = useAuth();
  const { data, addSponsorship } = useData();
  const [v, setV] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open) return;
    setV({
      phone: sponsor.phone,
      institution: sponsor.institution,
      email: sponsor.email,
      studentName: preselected ? fullName(preselected) : '',
      regNo: preselected?.regNo ?? '',
      supports: [],
    });
    setErrors({});
    setDone(false);
  }, [open, sponsor, preselected]);

  if (!open || !v) return null;

  const set = (k) => (e) => {
    setV((s) => ({ ...s, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined, form: undefined }));
  };

  const student = data.students.find((s) => s.regNo === v.regNo.trim().toUpperCase());
  const alreadyMine = student
    ? data.sponsorships.filter((s) => s.sponsorId === sponsor.id && s.studentId === student.id).flatMap((s) => s.supports)
    : [];

  const toggle = (key) => {
    setV((s) => ({ ...s, supports: s.supports.includes(key) ? s.supports.filter((x) => x !== key) : [...s.supports, key] }));
    setErrors((er) => ({ ...er, supports: undefined }));
  };

  async function submit() {
    const er = {};
    if (!isPhone(v.phone)) er.phone = 'Enter a valid 10-digit mobile number.';
    if (v.institution.trim().length < 2) er.institution = 'Institution name is required.';
    if (!isEmail(v.email)) er.email = 'Enter a valid email ID.';
    if (!v.regNo.trim()) er.regNo = 'Enter the student’s register number.';
    else if (!student) er.regNo = 'No student with this register number.';
    if (!v.studentName.trim()) er.studentName = 'Enter the student’s name.';
    else if (student && normalize(v.studentName) !== normalize(fullName(student))) {
      er.studentName = 'Name does not match the register number.';
    }
    if (student && !er.studentName && !isFullyVerified(student)) er.form = 'This student is still pending verification by the college.';
    if (!v.supports.length) er.supports = 'Choose at least one type of support.';
    setErrors(er);
    if (hasErrors(er)) return;

    setBusy(true);
    try {
      const res = await api.createSponsorship(sponsorToken, {
        institution: v.institution.trim(),
        phone: v.phone.trim(),
        email: v.email.trim().toLowerCase(),
        studentName: v.studentName.trim(),
        regNo: student.regNo,
        supports: v.supports,
      });
      addSponsorship(res.sponsorship);
      setDone(true);
    } catch (err) {
      setErrors({ ...(err.fields ?? {}), form: err.message });
    } finally {
      setBusy(false);
    }
  }

  const options = student ? NEEDS.filter((n) => student.needs.includes(n.key)) : [];

  return (
    <Modal
      open
      onClose={onClose}
      title={done ? 'Enrollment submitted' : 'Enroll support for a student'}
      description={done ? undefined : `The ${COLLEGE.short} scholarship cell will contact you to take it forward.`}
      footer={
        done ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={submit} loading={busy}>
              Submit enrollment
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div className="py-4 text-center">
          <CircleCheck className="mx-auto h-12 w-12 text-purple-500" />
          <p className="mt-3 font-semibold">Thank you for supporting {v.studentName}!</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-stone-600 dark:text-stone-300">
            The college will contact you on {v.phone} or {v.email}. You can see this under <b>My enrollments</b>.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {errors.form && <Alert tone="error">{errors.form}</Alert>}

          <section className="space-y-4">
            <h3 className="text-sm font-semibold">Your details</h3>
            <Field label="Institution / organisation name" htmlFor="en-inst" error={errors.institution} required>
              <Input id="en-inst" value={v.institution} onChange={set('institution')} error={errors.institution} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone number" htmlFor="en-phone" error={errors.phone} required>
                <Input id="en-phone" type="tel" inputMode="numeric" maxLength={10} value={v.phone} onChange={set('phone')} error={errors.phone} />
              </Field>
              <Field label="Email ID" htmlFor="en-email" error={errors.email} required>
                <Input id="en-email" type="email" value={v.email} onChange={set('email')} error={errors.email} />
              </Field>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold">Student</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Student name" htmlFor="en-sname" error={errors.studentName} required>
                <Input id="en-sname" value={v.studentName} onChange={set('studentName')} error={errors.studentName} />
              </Field>
              <Field label="College register number" htmlFor="en-reg" error={errors.regNo} required>
                <Input
                  id="en-reg"
                  value={v.regNo}
                  onChange={(e) => {
                    set('regNo')({ target: { value: e.target.value.toUpperCase() } });
                    setV((s) => ({ ...s, supports: [] }));
                  }}
                  error={errors.regNo}
                />
              </Field>
            </div>
            {student && (
              <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
                {student.department} · Year {student.year} · CGPA {student.cgpa}
                <StudentStatusBadge student={student} />
              </div>
            )}
          </section>

          <section>
            <h3 className="text-sm font-semibold">Support you will provide</h3>
            {!student ? (
              <p className="mt-2 text-sm text-stone-500">Enter a valid register number to see what this student needs.</p>
            ) : options.length === 0 ? (
              <p className="mt-2 text-sm text-stone-500">This student hasn’t listed any needs yet.</p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {options.map(({ key, label, icon: Icon }) => {
                  const on = v.supports.includes(key);
                  const taken = alreadyMine.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={taken}
                      onClick={() => toggle(key)}
                      aria-pressed={on}
                      className={cx(
                        'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
                        on
                          ? 'border-purple-600 bg-purple-50 text-purple-800 dark:border-purple-400 dark:bg-purple-500/10 dark:text-purple-300'
                          : 'border-stone-300 hover:border-purple-500 dark:border-stone-700',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="flex-1 text-left">{label}</span>
                      {on && <Check className="h-4 w-4" />}
                      {taken && <span className="text-[11px]">Enrolled</span>}
                    </button>
                  );
                })}
              </div>
            )}
            {errors.supports && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{errors.supports}</p>}
            {alreadyMine.length > 0 && (
              <p className="mt-2 text-xs text-stone-500">
                You have already enrolled for {alreadyMine.map((k) => NEED_LABEL[k]).join(', ')} for this student.
              </p>
            )}
          </section>
        </div>
      )}
    </Modal>
  );
}
