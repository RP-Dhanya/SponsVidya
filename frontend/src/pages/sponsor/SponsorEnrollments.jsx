import { Link } from 'react-router-dom';
import { HeartHandshake, Mail, Phone } from 'lucide-react';
import { Avatar, Button, Card, EmptyState, PageHeader } from '../../components/ui';
import { NeedChips, StudentStatusBadge } from '../../components/verification';
import { useData } from '../../context/DataContext';
import { useCurrentSponsor } from '../../hooks/useProfile';
import { formatDate } from '../../lib/utils';

export default function SponsorEnrollments() {
  const sponsor = useCurrentSponsor();
  const { data } = useData();
  const mine = data.sponsorships.filter((s) => s.sponsorId === sponsor.id);

  return (
    <div>
      <PageHeader title="My enrollments" subtitle="The college scholarship cell will contact you about each enrollment." />
      {mine.length === 0 ? (
        <Card>
          <EmptyState
            icon={HeartHandshake}
            title="You haven’t enrolled to support anyone yet"
            description="Browse verified students and choose the help you can give."
            action={
              <Link to="/sponsor/students">
                <Button>View students</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {mine.map((s) => {
            const student = data.students.find((x) => x.id === s.studentId);
            return (
              <Card key={s.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={s.studentName} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{s.studentName}</p>
                      <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                        {s.regNo}
                        {student && ` · ${student.department} · Year ${student.year} · CGPA ${student.cgpa}`}
                      </p>
                    </div>
                  </div>
                  {student && <StudentStatusBadge student={student} />}
                </div>
                <p className="mt-4 mb-1.5 text-xs text-stone-500 dark:text-stone-400">Support enrolled</p>
                <NeedChips needs={s.supports} />
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-stone-200 pt-3 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
                  <span>{s.institution}</span>
                  <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {s.phone}</span>
                  <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {s.email}</span>
                  <span>Enrolled {formatDate(s.createdAt)}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
