import { GraduationCap, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { cx } from '../lib/utils';

export function Logo({ className }) {
  return (
    <span className={cx('flex items-center gap-2', className)}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-purple-700 text-beige-50 shadow-sm dark:bg-purple-500 dark:text-stone-950">
        <GraduationCap className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="text-lg font-bold tracking-tight">
        Spons<span className="text-purple-700 dark:text-purple-400">Vidya</span>
      </span>
    </span>
  );
}

export function ThemeToggle({ className }) {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      className={cx(
        'grid h-10 w-10 place-items-center rounded-xl text-stone-700 ring-1 ring-stone-300/80 transition hover:bg-white/60 dark:text-stone-200 dark:ring-stone-700 dark:hover:bg-white/5',
        className,
      )}
    >
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
