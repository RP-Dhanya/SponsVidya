import { useState } from 'react';
import { Check, Save } from 'lucide-react';
import { Alert, Button, Card, PageHeader } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useCurrentStudent } from '../../hooks/useProfile';
import { api } from '../../lib/api';
import { NEEDS } from '../../lib/constants';
import { cx } from '../../lib/utils';

export default function StudentNeeds() {
  const student = useCurrentStudent();
  const { data, upsertStudent } = useData();
  const { studentToken } = useAuth();
  const [needs, setNeeds] = useState(student.needs);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const mine = data.sponsorships.filter((s) => s.studentId === student.id);
  const sponsorCount = (key) => new Set(mine.filter((s) => s.supports.includes(key)).map((s) => s.sponsorId)).size;

  const toggle = (key) => {
    setNeeds((n) => (n.includes(key) ? n.filter((x) => x !== key) : [...n, key]));
    setSaved(false);
  };

  async function save() {
    setBusy(true);
    setError('');
    try {
      const res = await api.updateStudentMe(studentToken, { needs });
      upsertStudent(res.student);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const changed = [...needs].sort().join() !== [...student.needs].sort().join();

  return (
    <div>
      <PageHeader title="Financial needs" subtitle="Choose what you need help with. Sponsors will see these on your profile." />
      <div className="grid gap-4 sm:grid-cols-2">
        {NEEDS.map(({ key, label, icon: Icon }) => {
          const on = needs.includes(key);
          const count = sponsorCount(key);
          return (
            <button
              key={key}
              type="button"
              onClick={() => toggle(key)}
              aria-pressed={on}
              className={cx(
                'flex items-center gap-4 rounded-2xl border p-5 text-left transition',
                on
                  ? 'border-purple-600 bg-purple-50/80 ring-1 ring-purple-600 dark:border-purple-400 dark:bg-purple-500/10 dark:ring-purple-400'
                  : 'border-beige-300/70 bg-white/70 hover:border-purple-500 dark:border-stone-800 dark:bg-stone-900/60',
              )}
            >
              <span
                className={cx(
                  'grid h-12 w-12 shrink-0 place-items-center rounded-xl',
                  on ? 'bg-purple-700 text-white dark:bg-purple-500 dark:text-stone-950' : 'bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-300',
                )}
              >
                <Icon className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{label}</span>
                <span className="block text-xs text-stone-500 dark:text-stone-400">
                  {count ? `${count} sponsor${count === 1 ? '' : 's'} enrolled` : on ? 'Requested' : 'Tap to request'}
                </span>
              </span>
              <span
                className={cx(
                  'grid h-6 w-6 place-items-center rounded-full border',
                  on ? 'border-purple-700 bg-purple-700 text-white dark:border-purple-400 dark:bg-purple-400 dark:text-stone-950' : 'border-stone-300 dark:border-stone-600',
                )}
              >
                {on && <Check className="h-4 w-4" />}
              </span>
            </button>
          );
        })}
      </div>
      <Card className="mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        {error ? (
          <Alert tone="error" className="flex-1">{error}</Alert>
        ) : saved && !changed ? (
          <Alert tone="success" className="flex-1">Your needs have been saved.</Alert>
        ) : (
          <p className="text-sm text-stone-600 dark:text-stone-300">
            {changed ? 'You have unsaved changes.' : 'Select one or more needs, then save.'}
          </p>
        )}
        <Button onClick={save} loading={busy} disabled={!changed}>
          <Save className="h-4 w-4" /> Save needs
        </Button>
      </Card>
    </div>
  );
}
