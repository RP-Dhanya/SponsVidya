import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, HandCoins, HeartHandshake } from 'lucide-react';
import { Button, Card, EmptyState, PageHeader, StatCard } from '../../components/ui';
import { NeedChips } from '../../components/verification';
import { useData } from '../../context/DataContext';
import { useCurrentSponsor } from '../../hooks/useProfile';
import { isFullyVerified } from '../../lib/constants';
import { formatDate } from '../../lib/utils';

export default function SponsorOverview() {
  const sponsor = useCurrentSponsor();
  const { data } = useData();
  const mine = data.sponsorships.filter((s) => s.sponsorId === sponsor.id);
  const verified = data.students.filter(isFullyVerified);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${sponsor.name.split(' ')[0]}`}
        subtitle={sponsor.institution}
        actions={
          <Link to="/sponsor/students">
            <Button>
              View students <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={BadgeCheck} label="Verified students" value={verified.length} />
        <StatCard icon={HandCoins} tone="amber" label="Verified & needing help" value={verified.filter((s) => s.needs.length).length} />
        <StatCard icon={HeartHandshake} tone="purple" label="Students you support" value={new Set(mine.map((s) => s.studentId)).size} />
      </div>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Your recent enrollments</h2>
          <Link to="/sponsor/enrollments" className="flex items-center gap-1 text-sm font-medium text-purple-700 hover:underline dark:text-purple-400">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {mine.length === 0 ? (
          <EmptyState icon={HeartHandshake} title="No enrollments yet" description="Pick a verified student from the Students page and choose how you’d like to help." />
        ) : (
          <ul className="divide-y divide-stone-200 dark:divide-stone-800">
            {mine.slice(0, 5).map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span className="min-w-0">
                  <span className="font-medium">{s.studentName}</span>
                  <span className="ml-2 text-xs text-stone-500">{s.regNo}</span>
                </span>
                <span className="flex items-center gap-3">
                  <NeedChips needs={s.supports} />
                  <span className="text-xs text-stone-500">{formatDate(s.createdAt)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
