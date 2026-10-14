import { BadgeCheck, CircleCheck, CircleDashed, CircleX, Clock } from 'lucide-react';
import { LAYERS, LAYER_META, NEEDS, VERIFICATION_STATUS, isFullyVerified, verifiedCount } from '../lib/constants';
import { cx, formatDate } from '../lib/utils';
import { Badge } from './ui';

const STATUS_ICON = { verified: CircleCheck, pending: Clock, rejected: CircleX, not_submitted: CircleDashed };

export function VerificationBadge({ status }) {
  const meta = VERIFICATION_STATUS[status] ?? VERIFICATION_STATUS.not_submitted;
  return (
    <Badge tone={meta.tone} icon={STATUS_ICON[status]}>
      {meta.label}
    </Badge>
  );
}

// Student-level status: "Verified" only once the admin has approved all three documents.
export function StudentStatusBadge({ student }) {
  return isFullyVerified(student) ? (
    <Badge tone="green" icon={BadgeCheck}>
      Verified
    </Badge>
  ) : (
    <Badge tone="amber" icon={Clock}>
      Pending
    </Badge>
  );
}

const RING = {
  verified: 'bg-purple-600 text-white',
  pending: 'bg-amber-400 text-amber-950',
  rejected: 'bg-red-500 text-white',
  not_submitted: 'bg-stone-200 text-stone-500 dark:bg-stone-800 dark:text-stone-400',
};

export function VerificationTracker({ student }) {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium">Document verification</p>
        <span className="text-sm text-stone-500 dark:text-stone-400">{verifiedCount(student)} of 3 verified</span>
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {LAYERS.map((layer) => {
          const v = student.verification[layer];
          const { title, icon: Icon } = LAYER_META[layer];
          return (
            <li
              key={layer}
              className="flex items-center gap-3 rounded-xl border border-stone-200/80 bg-white/50 p-3 dark:border-stone-800 dark:bg-stone-950/30"
            >
              <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-full', RING[v.status])}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{title}</p>
                <div className="mt-1">
                  <VerificationBadge status={v.status} />
                </div>
                {v.reviewedAt && v.status === 'verified' && (
                  <p className="mt-1 text-[11px] text-stone-500">on {formatDate(v.reviewedAt)}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// Per-document status chips (admin views).
export function VerificationChips({ student, className }) {
  const labels = { identity: 'Aadhaar', enrollment: 'Reg. form', financial: 'Income' };
  return (
    <div className={cx('flex flex-wrap gap-1.5', className)}>
      {LAYERS.map((layer) => {
        const status = student.verification[layer].status;
        const Icon = STATUS_ICON[status];
        return (
          <span
            key={layer}
            title={`${LAYER_META[layer].long}: ${VERIFICATION_STATUS[status].label}`}
            className={cx(
              'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
              status === 'verified' && 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300',
              status === 'pending' && 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
              status === 'rejected' && 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
              status === 'not_submitted' && 'bg-stone-200/70 text-stone-500 dark:bg-stone-800 dark:text-stone-400',
            )}
          >
            <Icon className="h-3 w-3" />
            {labels[layer]}
          </span>
        );
      })}
    </div>
  );
}

export function NeedChips({ needs, className, empty = 'None listed' }) {
  if (!needs?.length) return <span className={cx('text-xs text-stone-400', className)}>{empty}</span>;
  return (
    <div className={cx('flex flex-wrap gap-1.5', className)}>
      {NEEDS.filter((n) => needs.includes(n.key)).map(({ key, label, icon: Icon }) => (
        <span
          key={key}
          className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-1.5 py-0.5 text-[11px] font-medium text-sky-800 dark:bg-sky-500/15 dark:text-sky-300"
        >
          <Icon className="h-3 w-3" /> {label}
        </span>
      ))}
    </div>
  );
}
