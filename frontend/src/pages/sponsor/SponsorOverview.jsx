import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, HandCoins, HeartHandshake, Sparkles } from 'lucide-react';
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
  const needingHelp = verified.filter((s) => s.needs.length).length;
  const supportingCount = new Set(mine.map((s) => s.studentId)).size;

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

      {/* Enhanced 3D Stat Cards */}
      <div className="grid gap-6 sm:grid-cols-3">
        <div className="group relative h-32 perspective">
          <div className="relative h-full w-full transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl" style={{ transformStyle: 'preserve-3d' }}>
            <StatCard icon={BadgeCheck} label="Verified students" value={verified.length} className="h-full backdrop-blur-md border-green-200/50 shadow-lg shadow-green-500/20" />
          </div>
        </div>
        <div className="group relative h-32 perspective">
          <div className="relative h-full w-full transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl" style={{ transformStyle: 'preserve-3d' }}>
            <StatCard icon={HandCoins} tone="amber" label="Verified & needing help" value={needingHelp} className="h-full backdrop-blur-md border-amber-200/50 shadow-lg shadow-amber-500/20" />
          </div>
        </div>
        <div className="group relative h-32 perspective">
          <div className="relative h-full w-full transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl" style={{ transformStyle: 'preserve-3d' }}>
            <StatCard icon={HeartHandshake} tone="purple" label="Students you support" value={supportingCount} className="h-full backdrop-blur-md border-purple-200/50 shadow-lg shadow-purple-500/20" />
          </div>
        </div>
      </div>

      <Card className="p-6 bg-gradient-to-br from-white/80 via-purple-50/30 to-white/80 dark:from-stone-900/60 dark:via-purple-900/10 dark:to-stone-900/60 border-purple-200/30 dark:border-purple-900/30">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <Sparkles className="h-5 w-5 text-purple-700 dark:text-purple-400" />
            </div>
            <h2 className="font-bold text-stone-900 dark:text-white">Your Recent Enrollments</h2>
          </div>
          <Link to="/sponsor/enrollments" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 dark:bg-purple-700 dark:hover:bg-purple-600 transition-colors">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {mine.length === 0 ? (
          <EmptyState icon={HeartHandshake} title="No enrollments yet" description="Pick a verified student from the Students page and choose how you’d like to help." />
        ) : (
          <ul className="divide-y divide-stone-200/50 dark:divide-stone-700/50">
            {mine.slice(0, 5).map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4 hover:bg-white/30 dark:hover:bg-stone-800/30 px-2 -mx-2 rounded transition-colors">
                <span className="min-w-0">
                  <span className="font-medium text-stone-900 dark:text-stone-100">{s.studentName}</span>
                  <span className="ml-2 text-xs text-stone-500 dark:text-stone-400">{s.regNo}</span>
                </span>
                <span className="flex items-center gap-3">
                  <NeedChips needs={s.supports} />
                  <span className="text-xs text-stone-500 dark:text-stone-400">{formatDate(s.createdAt)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
