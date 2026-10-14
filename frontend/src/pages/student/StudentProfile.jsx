import { useState } from 'react';
import { EyeOff, Save } from 'lucide-react';
import StudentSummary from '../../components/StudentSummary';
import { Alert, Button, Card, Field, Input, PageHeader, Select } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useCurrentStudent } from '../../hooks/useProfile';
import { api } from '../../lib/api';
import { DEPARTMENTS, YEARS } from '../../lib/constants';
import { fullName } from '../../lib/utils';
import { isCgpa, isPhone } from '../../lib/validation';

export default function StudentProfile() {
  const student = useCurrentStudent();
  const { upsertStudent } = useData();
  const { studentToken } = useAuth();
  const [serverError, setServerError] = useState('');
  const [v, setV] = useState({
    phone: student.phone,
    department: student.department,
    year: String(student.year),
    cgpa: String(student.cgpa ?? ''),
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const set = (k) => (e) => {
    setV((s) => ({ ...s, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
    setSaved(false);
  };

  async function save(e) {
    e.preventDefault();
    const er = {};
    if (!isPhone(v.phone)) er.phone = 'Enter a valid 10-digit mobile number.';
    if (!isCgpa(v.cgpa)) er.cgpa = 'CGPA must be between 0 and 10.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    setServerError('');
    try {
      const res = await api.updateStudentMe(studentToken, {
        phone: v.phone.trim(),
        department: v.department,
        year: Number(v.year),
        cgpa: Number(v.cgpa),
      });
      upsertStudent(res.student);
      setSaved(true);
    } catch (err) {
      setErrors(err.fields ?? {});
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const preview = { ...student, department: v.department, year: v.year, cgpa: isCgpa(v.cgpa) ? Number(v.cgpa) : student.cgpa };

  return (
    <div>
      <PageHeader title="Profile" subtitle="Keep your details up to date." />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <form onSubmit={save} noValidate className="space-y-4">
            {saved && <Alert tone="success">Profile saved.</Alert>}
            {serverError && <Alert tone="error">{serverError}</Alert>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input value={fullName(student)} disabled />
              </Field>
              <Field label="Register number">
                <Input value={student.regNo} disabled />
              </Field>
              <Field label="Email ID">
                <Input value={student.email} disabled />
              </Field>
              <Field label="Phone number" htmlFor="p-phone" error={errors.phone}>
                <Input id="p-phone" value={v.phone} onChange={set('phone')} error={errors.phone} maxLength={10} inputMode="numeric" />
              </Field>
              <Field label="Department" htmlFor="p-dept">
                <Select id="p-dept" value={v.department} onChange={set('department')}>
                  {DEPARTMENTS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Year" htmlFor="p-year">
                <Select id="p-year" value={v.year} onChange={set('year')}>
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      Year {y}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="CGPA" htmlFor="p-cgpa" error={errors.cgpa}>
                <Input id="p-cgpa" type="number" step="0.01" value={v.cgpa} onChange={set('cgpa')} error={errors.cgpa} />
              </Field>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              To correct your name or register number, contact the college scholarship cell.
            </p>
            <div className="flex justify-end">
              <Button type="submit" loading={busy}>
                <Save className="h-4 w-4" /> Save profile
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <h2 className="text-sm font-semibold text-stone-500 uppercase dark:text-stone-400">What sponsors see</h2>
          <StudentSummary student={preview} />
          <Card className="p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <EyeOff className="h-4 w-4" /> Never shown to sponsors
            </p>
            <ul className="mt-2 space-y-1 text-sm text-stone-600 dark:text-stone-400">
              <li>• Email ID and phone number</li>
              <li>• Aadhaar card, registration form and income certificate</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
