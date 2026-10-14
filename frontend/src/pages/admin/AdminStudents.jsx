import { useState } from 'react';
import { Search, Users } from 'lucide-react';
import { Avatar, Card, EmptyState, Input, Modal, PageHeader, Select } from '../../components/ui';
import { NeedChips, StudentStatusBadge, VerificationChips, VerificationTracker } from '../../components/verification';
import { useData } from '../../context/DataContext';
import { DEPARTMENTS, NEED_LABEL, isFullyVerified } from '../../lib/constants';
import { formatDate, fullName } from '../../lib/utils';

export default function AdminStudents() {
  const { data } = useData();
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('');
  const [state, setState] = useState('');
  const [viewing, setViewing] = useState(null);

  const shown = data.students.filter((s) => {
    if (dept && s.department !== dept) return false;
    if (state === 'verified' && !isFullyVerified(s)) return false;
    if (state === 'pending' && isFullyVerified(s)) return false;
    if (q) {
      const hay = `${fullName(s)} ${s.regNo} ${s.email}`.toLowerCase();
      if (!hay.includes(q.trim().toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div>
      <PageHeader title="Students" subtitle={`${data.students.length} registered`} />
      <div className="mb-5 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <Input aria-label="Search" placeholder="Search name, register no. or email" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)} className="sm:w-48">
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </Select>
        <Select aria-label="Status" value={state} onChange={(e) => setState(e.target.value)} className="sm:w-40">
          <option value="">Any status</option>
          <option value="verified">Verified</option>
          <option value="pending">Pending</option>
        </Select>
      </div>

      <Card className="overflow-hidden">
        {shown.length === 0 ? (
          <EmptyState
            icon={Users}
            title={data.students.length ? 'No students found' : 'No students registered yet'}
            description={data.students.length ? 'Adjust the search or filters.' : 'Students will appear here once they register.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-stone-200 text-xs text-stone-500 uppercase dark:border-stone-800 dark:text-stone-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Dept / Year</th>
                  <th className="px-4 py-3 font-medium">CGPA</th>
                  <th className="px-4 py-3 font-medium">Documents</th>
                  <th className="px-4 py-3 font-medium">Needs</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Sponsors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {shown.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setViewing(s)}
                    className="cursor-pointer transition hover:bg-stone-900/[0.03] dark:hover:bg-white/[0.03]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={fullName(s)} size="sm" />
                        <div>
                          <p className="font-medium">{fullName(s)}</p>
                          <p className="font-mono text-xs text-stone-500">{s.regNo}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {s.department} · {s.year}
                    </td>
                    <td className="px-4 py-3">{s.cgpa}</td>
                    <td className="px-4 py-3">
                      <VerificationChips student={s} />
                    </td>
                    <td className="px-4 py-3">
                      <NeedChips needs={s.needs} />
                    </td>
                    <td className="px-4 py-3">
                      <StudentStatusBadge student={s} />
                    </td>
                    <td className="px-4 py-3">{data.sponsorships.filter((x) => x.studentId === s.id).length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {viewing && (
        <StudentModal
          student={data.students.find((s) => s.id === viewing.id) ?? viewing}
          sponsorships={data.sponsorships.filter((x) => x.studentId === viewing.id)}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}

function StudentModal({ student: s, sponsorships, onClose }) {
  const rows = [
    ['Register number', s.regNo],
    ['Email ID', s.email],
    ['Phone', s.phone],
    ['Department', s.department],
    ['Year', `Year ${s.year}`],
    ['CGPA', s.cgpa],
    ['Registered', formatDate(s.joinedAt)],
  ];
  return (
    <Modal open onClose={onClose} size="lg" title={fullName(s)} description="College view (confidential)">
      <div className="space-y-5">
        <StudentStatusBadge student={s} />
        <VerificationTracker student={s} />
        <dl className="grid gap-x-6 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-stone-200 py-2 text-sm dark:border-stone-800">
              <dt className="text-stone-500 dark:text-stone-400">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <div>
          <h3 className="mb-2 text-sm font-semibold">Financial needs</h3>
          <NeedChips needs={s.needs} />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold">Sponsors ({sponsorships.length})</h3>
          {sponsorships.length === 0 ? (
            <p className="text-sm text-stone-500">No sponsors yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {sponsorships.map((x) => (
                <li key={x.id} className="flex flex-wrap justify-between gap-2">
                  <span className="font-medium">{x.institution}</span>
                  <span className="text-stone-500">{x.supports.map((k) => NEED_LABEL[k]).join(', ')}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}
