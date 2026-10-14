import { HeartHandshake } from 'lucide-react';
import { Avatar, Card, EmptyState, PageHeader } from '../../components/ui';
import { NeedChips } from '../../components/verification';
import { useData } from '../../context/DataContext';
import { useCurrentStudent } from '../../hooks/useProfile';
import { COLLEGE } from '../../lib/constants';
import { formatDate } from '../../lib/utils';

export default function StudentSponsors() {
  const student = useCurrentStudent();
  const { data } = useData();
  const list = data.sponsorships.filter((s) => s.studentId === student.id);

  return (
    <div>
      <PageHeader title="My sponsors" subtitle={`The ${COLLEGE.short} scholarship cell coordinates with each sponsor.`} />
      {list.length === 0 ? (
        <Card>
          <EmptyState icon={HeartHandshake} title="No sponsors yet" description="Sponsors who enroll to support you will be listed here." />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="flex items-center gap-3">
                <Avatar name={s.institution} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{s.institution}</p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Enrolled on {formatDate(s.createdAt)}</p>
                </div>
              </div>
              <p className="mt-4 mb-1.5 text-xs text-stone-500 dark:text-stone-400">Supporting you with</p>
              <NeedChips needs={s.supports} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
