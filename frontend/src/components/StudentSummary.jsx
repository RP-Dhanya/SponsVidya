import { fullName } from '../lib/utils';
import { Avatar, Card } from './ui';
import { NeedChips, StudentStatusBadge } from './verification';

// Exactly what a sponsor can see about a student — nothing more.
export default function StudentSummary({ student, className }) {
  const rows = [
    ['Register no.', student.regNo],
    ['Department', student.department],
    ['Year', `Year ${student.year}`],
    ['CGPA', student.cgpa ?? '—'],
  ];
  return (
    <Card className={className ?? 'p-5'}>
      <div className="flex items-start gap-3">
        <Avatar name={fullName(student)} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{fullName(student)}</p>
          <div className="mt-1">
            <StudentStatusBadge student={student} />
          </div>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-stone-500 dark:text-stone-400">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4">
        <p className="mb-1.5 text-xs text-stone-500 dark:text-stone-400">Financial help needed</p>
        <NeedChips needs={student.needs} />
      </div>
    </Card>
  );
}
