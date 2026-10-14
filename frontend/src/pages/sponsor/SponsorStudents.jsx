import { useState } from 'react';
import { HandHeart, Search, Users } from 'lucide-react';
import { Button, Card, EmptyState, Input, PageHeader, Select } from '../../components/ui';
import { NeedChips, StudentStatusBadge } from '../../components/verification';
import { useData } from '../../context/DataContext';
import { useCurrentSponsor } from '../../hooks/useProfile';
import { DEPARTMENTS, NEEDS, YEARS, isFullyVerified } from '../../lib/constants';
import { fullName } from '../../lib/utils';
import EnrollModal from './EnrollModal';

export default function SponsorStudents() {
  const sponsor = useCurrentSponsor();
  const { data } = useData();
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('');
  const [year, setYear] = useState('');
  const [need, setNeed] = useState('');
  const [status, setStatus] = useState('');
  const [enrolling, setEnrolling] = useState({ open: false, student: null });

  const shown = data.students
    .filter((s) => {
      if (dept && s.department !== dept) return false;
      if (year && s.year !== Number(year)) return false;
      if (need && !s.needs.includes(need)) return false;
      if (status === 'verified' && !isFullyVerified(s)) return false;
      if (status === 'pending' && isFullyVerified(s)) return false;
      if (q) {
        const hay = `${fullName(s)} ${s.regNo}`.toLowerCase();
        if (!hay.includes(q.trim().toLowerCase())) return false;
      }
      return true;
    })
    // Verified students first, then by name.
    .sort((a, b) => Number(isFullyVerified(b)) - Number(isFullyVerified(a)) || fullName(a).localeCompare(fullName(b)));

  return (
    <div>
      <PageHeader
        title="Students"
        subtitle="Choose a verified student to support. Students stay pending until the college verifies their documents."
        actions={
          <Button onClick={() => setEnrolling({ open: true, student: null })}>
            <HandHeart className="h-4 w-4" /> Enroll by register no.
          </Button>
        }
      />

      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <Input aria-label="Search" placeholder="Name or register no." className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </Select>
        <Select aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">All years</option>
          {YEARS.map((y) => (
            <option key={y} value={y}>
              Year {y}
            </option>
          ))}
        </Select>
        <Select aria-label="Need" value={need} onChange={(e) => setNeed(e.target.value)}>
          <option value="">Any need</option>
          {NEEDS.map((n) => (
            <option key={n.key} value={n.key}>
              {n.label}
            </option>
          ))}
        </Select>
        <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Any status</option>
          <option value="verified">Verified</option>
          <option value="pending">Pending</option>
        </Select>
      </div>

      <Card className="overflow-hidden">
        {shown.length === 0 ? (
          <EmptyState
            icon={Users}
            title={data.students.length ? 'No students match these filters' : 'No students registered yet'}
            description={data.students.length ? 'Try changing the filters.' : 'Students will appear here as they register.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-stone-200 text-xs text-stone-500 uppercase dark:border-stone-800 dark:text-stone-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Register no.</th>
                  <th className="px-4 py-3 font-medium">Dept</th>
                  <th className="px-4 py-3 font-medium">Year</th>
                  <th className="px-4 py-3 font-medium">CGPA</th>
                  <th className="px-4 py-3 font-medium">Financial need</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {shown.map((s) => {
                  const verified = isFullyVerified(s);
                  return (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-medium">{fullName(s)}</td>
                      <td className="px-4 py-3 font-mono text-xs">{s.regNo}</td>
                      <td className="px-4 py-3">{s.department}</td>
                      <td className="px-4 py-3">{s.year}</td>
                      <td className="px-4 py-3">{s.cgpa ?? '—'}</td>
                      <td className="px-4 py-3">
                        <NeedChips needs={s.needs} />
                      </td>
                      <td className="px-4 py-3">
                        <StudentStatusBadge student={s} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          disabled={!verified || !s.needs.length}
                          title={!verified ? 'Pending verification by the college' : !s.needs.length ? 'No needs listed' : undefined}
                          onClick={() => setEnrolling({ open: true, student: s })}
                        >
                          Support
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <EnrollModal
        open={enrolling.open}
        student={enrolling.student}
        sponsor={sponsor}
        onClose={() => setEnrolling({ open: false, student: null })}
      />
    </div>
  );
}
