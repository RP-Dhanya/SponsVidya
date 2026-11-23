import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, HandHeart, HeartHandshake, ShieldCheck, Users, TrendingUp } from 'lucide-react';
import { Card, EmptyState, PageHeader, ProgressBar, StatCard } from '../../components/ui';
import { NeedChips, VerificationBadge } from '../../components/verification';
import { useData } from '../../context/DataContext';
import { COLLEGE, LAYERS, LAYER_META, isFullyVerified } from '../../lib/constants';
import { formatDate, fullName } from '../../lib/utils';

export default function AdminOverview() {
  const { data } = useData();

  const pendingVerifs = data.students.flatMap((s) =>
    LAYERS.filter((l) => s.verification[l].status === 'pending').map((layer) => ({ student: s, layer, ...s.verification[layer] })),
  );
  const total = data.students.length;
  const verified = data.students.filter(isFullyVerified).length;
  const verificationRate = total > 0 ? Math.round((verified / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Admin dashboard" subtitle={`${COLLEGE.name} · Scholarship cell`} />

      {/* Enhanced 3D Stat Cards */}
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <div className="group relative h-32 perspective">
          <div className="relative h-full w-full transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl" style={{ transformStyle: 'preserve-3d' }}>
            <StatCard icon={Users} label="Registered students" value={total} className="h-full backdrop-blur-md border-purple-200/50 shadow-lg shadow-purple-500/20" />
          </div>
        </div>
        <div className="group relative h-32 perspective">
          <div className="relative h-full w-full transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl" style={{ transformStyle: 'preserve-3d' }}>
            <StatCard icon={BadgeCheck} tone="green" label="Verified students" value={verified} hint={`${verificationRate}% verified`} className="h-full backdrop-blur-md border-green-200/50 shadow-lg shadow-green-500/20" />
          </div>
        </div>
        <div className="group relative h-32 perspective">
          <div className="relative h-full w-full transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl" style={{ transformStyle: 'preserve-3d' }}>
            <StatCard icon={ShieldCheck} tone="amber" label="Documents to verify" value={pendingVerifs.length} className="h-full backdrop-blur-md border-amber-200/50 shadow-lg shadow-amber-500/20" />
          </div>
        </div>
        <div className="group relative h-32 perspective">
          <div className="relative h-full w-full transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl" style={{ transformStyle: 'preserve-3d' }}>
            <StatCard icon={HandHeart} tone="purple" label="Sponsors" value={data.sponsors.length} hint={`${data.sponsorships.length} enrollments`} className="h-full backdrop-blur-md border-purple-200/50 shadow-lg shadow-purple-500/20" />
          </div>
        </div>
      </div>

      <Card className="p-6 bg-gradient-to-br from-white/80 via-purple-50/50 to-white/80 dark:from-stone-900/60 dark:via-purple-900/20 dark:to-stone-900/60">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-lg bg-purple-100 dark:bg-purple-900/30">
            <TrendingUp className="h-5 w-5 text-purple-700 dark:text-purple-400" />
          </div>
          <h2 className="text-lg font-bold text-stone-900 dark:text-white">Verification Progress</h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          {LAYERS.map((layer) => {
            const n = data.students.filter((s) => s.verification[layer].status === 'verified').length;
            const Icon = LAYER_META[layer].icon;
            const pct = total > 0 ? Math.round((n / total) * 100) : 0;
            return (
              <div key={layer} className="relative p-4 rounded-xl bg-white/50 dark:bg-stone-800/50 backdrop-blur-sm border border-stone-200/50 dark:border-stone-700/50 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-gradient-to-br from-purple-100 to-purple-50 dark:from-purple-900/40 dark:to-purple-900/20">
                      <Icon className="h-4 w-4 text-purple-700 dark:text-purple-400" />
                    </div>
                    <span className="font-medium text-sm text-stone-900 dark:text-stone-100">{LAYER_META[layer].title}</span>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">{pct}%</span>
                </div>
                <ProgressBar className="mt-2" value={n} max={total} />
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-2">{n} of {total} verified</p>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 bg-gradient-to-br from-white/80 via-red-50/30 to-white/80 dark:from-stone-900/60 dark:via-red-900/10 dark:to-stone-900/60 border-red-200/30 dark:border-red-900/30">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-red-100 dark:bg-red-900/30">
                <ShieldCheck className="h-5 w-5 text-red-700 dark:text-red-400" />
              </div>
              <h2 className="font-bold text-stone-900 dark:text-white">Documents Awaiting Review</h2>
            </div>
            <Link to="/admin/verifications" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 transition-colors">
              Review <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {pendingVerifs.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="All caught up" description="No documents are waiting for verification." />
          ) : (
            <ul className="divide-y divide-stone-200/50 dark:divide-stone-700/50">
              {pendingVerifs.slice(0, 5).map((v) => (
                <li key={`${v.student.id}-${v.layer}`} className="flex items-center justify-between gap-3 py-4 hover:bg-white/30 dark:hover:bg-stone-800/30 px-2 -mx-2 rounded transition-colors">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-stone-900 dark:text-stone-100">{fullName(v.student)}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {LAYER_META[v.layer].title} · {formatDate(v.submittedAt)}
                    </p>
                  </div>
                  <VerificationBadge status="pending" />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 bg-gradient-to-br from-white/80 via-green-50/30 to-white/80 dark:from-stone-900/60 dark:via-green-900/10 dark:to-stone-900/60 border-green-200/30 dark:border-green-900/30">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-green-100 dark:bg-green-900/30">
                <HeartHandshake className="h-5 w-5 text-green-700 dark:text-green-400" />
              </div>
              <h2 className="font-bold text-stone-900 dark:text-white">Latest Sponsor Enrollments</h2>
            </div>
            <Link to="/admin/sponsorships" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600 transition-colors">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {data.sponsorships.length === 0 ? (
            <EmptyState icon={HeartHandshake} title="No enrollments yet" description="Sponsor enrollments will appear here." />
          ) : (
            <ul className="divide-y divide-stone-200/50 dark:divide-stone-700/50">
              {data.sponsorships.slice(0, 5).map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4 hover:bg-white/30 dark:hover:bg-stone-800/30 px-2 -mx-2 rounded transition-colors">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-stone-900 dark:text-stone-100">{s.institution}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      → {s.studentName} ({s.regNo})
                    </p>
                  </div>
                  <NeedChips needs={s.supports} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
