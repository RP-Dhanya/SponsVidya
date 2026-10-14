import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, HandHeart, HeartHandshake, ShieldCheck, Users } from 'lucide-react';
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

  return (
    <div className="space-y-6">
      <PageHeader title="Admin dashboard" subtitle={`${COLLEGE.name} · Scholarship cell`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Registered students" value={total} />
        <StatCard icon={BadgeCheck} tone="green" label="Verified students" value={data.students.filter(isFullyVerified).length} />
        <StatCard icon={ShieldCheck} tone="amber" label="Documents to verify" value={pendingVerifs.length} />
        <StatCard icon={HandHeart} tone="purple" label="Sponsors" value={data.sponsors.length} hint={`${data.sponsorships.length} enrollments`} />
      </div>

      <Card className="p-5">
        <h2 className="font-semibold">Verification progress</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          {LAYERS.map((layer) => {
            const n = data.students.filter((s) => s.verification[layer].status === 'verified').length;
            const Icon = LAYER_META[layer].icon;
            return (
              <div key={layer}>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium">
                    <Icon className="h-4 w-4 text-stone-500" /> {LAYER_META[layer].title}
                  </span>
                  <span className="text-stone-500 dark:text-stone-400">
                    {n}/{total}
                  </span>
                </div>
                <ProgressBar className="mt-2" value={n} max={total} />
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Documents awaiting verification</h2>
            <Link to="/admin/verifications" className="flex items-center gap-1 text-sm font-medium text-purple-700 hover:underline dark:text-purple-400">
              Review <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {pendingVerifs.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="All caught up" description="No documents are waiting for verification." />
          ) : (
            <ul className="divide-y divide-stone-200 dark:divide-stone-800">
              {pendingVerifs.slice(0, 5).map((v) => (
                <li key={`${v.student.id}-${v.layer}`} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{fullName(v.student)}</p>
                    <p className="text-xs text-stone-500">
                      {LAYER_META[v.layer].title} · {formatDate(v.submittedAt)}
                    </p>
                  </div>
                  <VerificationBadge status="pending" />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Latest sponsor enrollments</h2>
            <Link to="/admin/sponsorships" className="flex items-center gap-1 text-sm font-medium text-purple-700 hover:underline dark:text-purple-400">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {data.sponsorships.length === 0 ? (
            <EmptyState icon={HeartHandshake} title="No enrollments yet" description="Sponsor enrollments will appear here." />
          ) : (
            <ul className="divide-y divide-stone-200 dark:divide-stone-800">
              {data.sponsorships.slice(0, 5).map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.institution}</p>
                    <p className="text-xs text-stone-500">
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
