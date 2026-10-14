import { useState } from 'react';
import { HeartHandshake, Mail, Phone, Search } from 'lucide-react';
import { Card, EmptyState, Input, PageHeader, Select } from '../../components/ui';
import { NeedChips } from '../../components/verification';
import { useData } from '../../context/DataContext';
import { NEEDS } from '../../lib/constants';
import { formatDate } from '../../lib/utils';

// Sponsor enrollments with contact details, so the scholarship cell can follow up offline.
export default function AdminSponsorships() {
  const { data } = useData();
  const [q, setQ] = useState('');
  const [need, setNeed] = useState('');

  const shown = data.sponsorships.filter((s) => {
    if (need && !s.supports.includes(need)) return false;
    if (q) {
      const hay = `${s.institution} ${s.sponsorName} ${s.studentName} ${s.regNo} ${s.email} ${s.phone}`.toLowerCase();
      if (!hay.includes(q.trim().toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div>
      <PageHeader title="Sponsor enrollments" subtitle="Contact sponsors to complete each sponsorship. A student may have several sponsors." />
      <div className="mb-5 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <Input aria-label="Search" placeholder="Search sponsor, institution, student or register no." className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select aria-label="Support type" value={need} onChange={(e) => setNeed(e.target.value)} className="sm:w-44">
          <option value="">All support types</option>
          {NEEDS.map((n) => (
            <option key={n.key} value={n.key}>
              {n.label}
            </option>
          ))}
        </Select>
      </div>

      <Card className="overflow-hidden">
        {shown.length === 0 ? (
          <EmptyState
            icon={HeartHandshake}
            title={data.sponsorships.length ? 'No enrollments match' : 'No enrollments yet'}
            description={data.sponsorships.length ? 'Adjust the search or filter.' : 'When sponsors enroll to support a student, they will appear here.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-stone-200 text-xs text-stone-500 uppercase dark:border-stone-800 dark:text-stone-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Sponsor</th>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Support</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {shown.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{s.institution}</p>
                      <p className="text-xs text-stone-500">{s.sponsorName}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <a href={`tel:${s.phone}`} className="flex items-center gap-1 hover:underline">
                        <Phone className="h-3 w-3" /> {s.phone}
                      </a>
                      <a href={`mailto:${s.email}`} className="mt-1 flex items-center gap-1 hover:underline">
                        <Mail className="h-3 w-3" /> {s.email}
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{s.studentName}</p>
                      <p className="font-mono text-xs text-stone-500">{s.regNo}</p>
                    </td>
                    <td className="px-4 py-3">
                      <NeedChips needs={s.supports} />
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-500">{formatDate(s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
