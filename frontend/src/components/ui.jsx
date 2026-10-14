import { useEffect } from 'react';
import { CircleAlert, CircleCheck, Inbox, Info, LoaderCircle, RefreshCw, TriangleAlert, X } from 'lucide-react';
import { cx } from '../lib/utils';

export function Spinner({ className = 'h-5 w-5' }) {
  return <LoaderCircle className={cx('animate-spin', className)} aria-hidden="true" />;
}

const BTN_VARIANTS = {
  primary:
    'bg-purple-700 text-white shadow-sm hover:bg-purple-800 dark:bg-purple-500 dark:text-stone-950 dark:hover:bg-purple-400',
  secondary:
    'bg-white/70 text-stone-800 ring-1 ring-stone-300 hover:bg-white dark:bg-stone-800/70 dark:text-stone-100 dark:ring-stone-700 dark:hover:bg-stone-800',
  ghost: 'text-stone-700 hover:bg-stone-900/5 dark:text-stone-300 dark:hover:bg-white/5',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
  success: 'bg-purple-600 text-white shadow-sm hover:bg-purple-700',
};
const BTN_SIZES = { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4 text-sm', lg: 'h-12 px-6 text-base' };

export function Button({ variant = 'primary', size = 'md', loading = false, type = 'button', className, children, disabled, ...props }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cx(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 disabled:cursor-not-allowed disabled:opacity-55',
        BTN_VARIANTS[variant],
        BTN_SIZES[size],
        className,
      )}
      {...props}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cx(
        'rounded-2xl border border-beige-300/70 bg-white/70 shadow-sm shadow-stone-900/5 backdrop-blur dark:border-stone-800 dark:bg-stone-900/60',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

const BADGE_TONES = {
  neutral: 'bg-stone-200/70 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  green: 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  blue: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  teal: 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300',
  purple: 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
};

export function Badge({ tone = 'neutral', icon: Icon, className, children }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        BADGE_TONES[tone],
        className,
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
      {children}
    </span>
  );
}

export const inputClass = (error) =>
  cx(
    'block w-full rounded-xl border bg-white/80 px-3.5 py-2.5 text-sm text-stone-900 shadow-sm outline-none transition placeholder:text-stone-400 focus:ring-2 disabled:opacity-60 dark:bg-stone-950/50 dark:text-stone-100 dark:placeholder:text-stone-500',
    error
      ? 'border-red-400 focus:ring-red-400/30 dark:border-red-500/70'
      : 'border-stone-300 focus:border-purple-600 focus:ring-purple-600/20 dark:border-stone-700 dark:focus:border-purple-400',
  );

export function Field({ label, htmlFor, error, hint, required, className, children }) {
  return (
    <div className={cx('space-y-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-sm font-medium text-stone-700 dark:text-stone-300">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400" role="alert">
          <CircleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-stone-500 dark:text-stone-400">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ error, className, ...props }) {
  return <input className={cx(inputClass(error), className)} aria-invalid={!!error} {...props} />;
}

export function Select({ error, className, children, ...props }) {
  return (
    <select className={cx(inputClass(error), 'pr-8', className)} aria-invalid={!!error} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ error, className, ...props }) {
  return <textarea className={cx(inputClass(error), 'min-h-24', className)} aria-invalid={!!error} {...props} />;
}

export function Checkbox({ label, error, className, ...props }) {
  return (
    <div className={className}>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-stone-700 dark:text-stone-300">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-stone-300 accent-purple-700 dark:accent-purple-400"
          {...props}
        />
        <span>{label}</span>
      </label>
      {error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function ProgressBar({ value, max, className, tone = 'teal' }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      className={cx('h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800', className)}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cx(
          'h-full rounded-full transition-all duration-500',
          tone === 'amber' ? 'bg-amber-500' : pct >= 100 ? 'bg-purple-500' : 'bg-purple-600 dark:bg-purple-400',
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'teal' }) {
  const tones = {
    teal: 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    green: 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
    purple: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    red: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  };
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        {Icon && (
          <span className={cx('grid h-10 w-10 place-items-center rounded-xl', tones[tone])}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
        <p className="text-sm text-stone-500 dark:text-stone-400">{label}</p>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{hint}</p>}
    </Card>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }) {
  return (
    <div className={cx('flex flex-col items-center px-6 py-12 text-center', className)}>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-beige-200 text-stone-500 dark:bg-stone-800 dark:text-stone-400">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-stone-500 dark:text-stone-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', description, onRetry, action }) {
  return (
    <Card className="flex flex-col items-center px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300">
        <TriangleAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-stone-500 dark:text-stone-400">{description}</p>}
      <div className="mt-5 flex gap-2">
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" /> Try again
          </Button>
        )}
        {action}
      </div>
    </Card>
  );
}

const ALERT_TONES = {
  info: ['border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200', Info],
  warning: ['border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200', TriangleAlert],
  error: ['border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200', CircleAlert],
  success: ['border-purple-200 bg-purple-50 text-purple-900 dark:border-purple-500/30 dark:bg-purple-500/10 dark:text-purple-200', CircleCheck],
};

export function Alert({ tone = 'info', title, children, action, className }) {
  const [classes, Icon] = ALERT_TONES[tone];
  return (
    <div className={cx('flex gap-3 rounded-xl border p-3.5 text-sm', classes, className)} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5 opacity-90' : ''}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx('animate-pulse rounded-xl bg-stone-300/50 dark:bg-stone-800', className)} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}

const AVATAR_COLORS = [
  'bg-purple-600', 'bg-amber-600', 'bg-rose-600', 'bg-sky-600', 'bg-violet-600', 'bg-purple-600', 'bg-orange-600',
];

export function Avatar({ name = '?', size = 'md', className }) {
  const initials = name
    .replace(/[^A-Za-z\s]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  const hash = [...name].reduce((h, c) => h + c.charCodeAt(0), 0);
  const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-11 w-11 text-sm', lg: 'h-16 w-16 text-lg' };
  return (
    <span
      className={cx(
        'grid shrink-0 place-items-center rounded-full font-semibold text-white',
        AVATAR_COLORS[hash % AVATAR_COLORS.length],
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {initials || '?'}
    </span>
  );
}

export function Modal({ open, onClose, title, description, size = 'md', children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  const widths = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-stone-900/30 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          'relative flex max-h-[92vh] w-full flex-col rounded-t-3xl border border-white/60 bg-beige-50/90 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-stone-900/90 sm:rounded-3xl',
          widths[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-200/70 px-5 py-4 dark:border-stone-800">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">{description}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-900/5 dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-stone-200/70 px-5 py-3 dark:border-stone-800">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cx('flex gap-1 overflow-x-auto rounded-xl bg-stone-900/5 p-1 dark:bg-white/5', className)} role="tablist">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition',
            value === t.value
              ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-800 dark:text-white'
              : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white',
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className="rounded-full bg-stone-900/10 px-1.5 text-xs dark:bg-white/10">{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
