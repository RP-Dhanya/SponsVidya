import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, HandCoins, HeartHandshake, Zap } from 'lucide-react';
import { Alert, Button, Card, EmptyState, PageHeader, StatCard } from '../../components/ui';
import { NeedChips, StudentStatusBadge, VerificationTracker } from '../../components/verification';
import { useData } from '../../context/DataContext';
import { useCurrentStudent } from '../../hooks/useProfile';
import { NEED_LABEL, isFullyVerified, verifiedCount } from '../../lib/constants';
import { formatDate } from '../../lib/utils';

export default function StudentOverview() {
  const student = useCurrentStudent();
  const { data } = useData();
  const sponsorships = data.sponsorships.filter((s) => s.studentId === student.id);
  const verified = isFullyVerified(student);
  const docCount = verifiedCount(student);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${student.firstName}`}
        subtitle={`${student.regNo} · ${student.department} · Year ${student.year}`}
        actions={<StudentStatusBadge student={student} />}
      />

      {!verified && (
        <Alert
          tone="warning"
          title="Your profile is pending verification"
          action={
            <Link to="/student/verification">
              <Button size="sm">Upload documents</Button>
            </Link>
          }
        >
          Upload your Aadhaar card, college registration form and income certificate. Sponsors can support you once the
          admin has verified all three.
        </Alert>
      )}

      {student.needs.length === 0 && (
        <Alert
          tone="info"
          action={
            <Link to="/student/needs">
              <Button size="sm" variant="secondary">Add needs</Button>
            </Link>
          }
        >
          Tell sponsors what you need help with — fees, laptop, hostel or mess.
        </Alert>
      )}

      <Card className="p-6 bg-gradient-to-br from-white/80 via-blue-50/30 to-white/80 dark:from-stone-900/60 dark:via-blue-900/10 dark:to-stone-900/60">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-lg bg-blue-100 dark:bg-blue-900/30">
            <Zap className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          </div>
          <h2 className="text-lg font-bold text-stone-900 dark:text-white">Your Progress</h2>
        </div>
        <VerificationTracker student={student} />
      </Card>

      {/* Enhanced 3D Stat Cards */}
      <div className="grid gap-6 sm:grid-cols-3">
        <div className="group relative h-32 perspective">
          <div className="relative h-full w-full transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl" style={{ transformStyle: 'preserve-3d' }}>
            <StatCard icon={BadgeCheck} label="Documents verified" value={`${docCount} / 3`} className="h-full backdrop-blur-md border-blue-200/50 shadow-lg shadow-blue-500/20" />
          </div>
        </div>
        <div className="group relative h-32 perspective">
          <div className="relative h-full w-full transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl" style={{ transformStyle: 'preserve-3d' }}>
            <StatCard icon={HandCoins} tone="amber" label="Needs listed" value={student.needs.length} className="h-full backdrop-blur-md border-amber-200/50 shadow-lg shadow-amber-500/20" />
          </div>
        </div>
        <div className="group relative h-32 perspective">
          <div className="relative h-full w-full transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl" style={{ transformStyle: 'preserve-3d' }}>
            <StatCard icon={HeartHandshake} tone="purple" label="Sponsors" value={new Set(sponsorships.map((s) => s.sponsorId)).size} className="h-full backdrop-blur-md border-purple-200/50 shadow-lg shadow-purple-500/20" />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 bg-gradient-to-br from-white/80 via-amber-50/30 to-white/80 dark:from-stone-900/60 dark:via-amber-900/10 dark:to-stone-900/60 border-amber-200/30 dark:border-amber-900/30">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <HandCoins className="h-5 w-5 text-amber-700 dark:text-amber-400" />
              </div>
              <h2 className="font-bold text-stone-900 dark:text-white">Help you’ve asked for</h2>
            </div>
            <Link to="/student/needs" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 dark:bg-amber-700 dark:hover:bg-amber-600 transition-colors">
              Edit <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <NeedChips needs={student.needs} empty="You haven’t listed any needs yet." />
        </Card>

        <Card className="p-6 bg-gradient-to-br from-white/80 via-purple-50/30 to-white/80 dark:from-stone-900/60 dark:via-purple-900/10 dark:to-stone-900/60 border-purple-200/30 dark:border-purple-900/30">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <HeartHandshake className="h-5 w-5 text-purple-700 dark:text-purple-400" />
              </div>
              <h2 className="font-bold text-stone-900 dark:text-white">Recent sponsors</h2>
            </div>
            <Link to="/student/sponsors" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 dark:bg-purple-700 dark:hover:bg-purple-600 transition-colors">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {sponsorships.length === 0 ? (
            <EmptyState icon={HeartHandshake} title="No sponsors yet" description="When a sponsor enrolls to support you, it will appear here." />
          ) : (
            <ul className="divide-y divide-stone-200/50 dark:divide-stone-700/50">
              {sponsorships.slice(0, 4).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-4 hover:bg-white/30 dark:hover:bg-stone-800/30 px-2 -mx-2 rounded transition-colors">
                  <span className="min-w-0 truncate font-medium text-stone-900 dark:text-stone-100">{s.institution}</span>
                  <span className="shrink-0 text-xs text-stone-500 dark:text-stone-400">
                    {s.supports.map((k) => NEED_LABEL[k]).join(‘, ‘)} · {formatDate(s.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
