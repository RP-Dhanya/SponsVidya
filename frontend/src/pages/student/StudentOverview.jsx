import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, HandCoins, HeartHandshake } from 'lucide-react';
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

      <Card className="p-5">
        <VerificationTracker student={student} />
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={BadgeCheck} label="Documents verified" value={`${verifiedCount(student)} / 3`} />
        <StatCard icon={HandCoins} tone="amber" label="Needs listed" value={student.needs.length} />
        <StatCard icon={HeartHandshake} tone="purple" label="Sponsors" value={new Set(sponsorships.map((s) => s.sponsorId)).size} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Help you’ve asked for</h2>
            <Link to="/student/needs" className="flex items-center gap-1 text-sm font-medium text-purple-700 hover:underline dark:text-purple-400">
              Edit <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <NeedChips needs={student.needs} empty="You haven’t listed any needs yet." />
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Recent sponsors</h2>
            <Link to="/student/sponsors" className="flex items-center gap-1 text-sm font-medium text-purple-700 hover:underline dark:text-purple-400">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {sponsorships.length === 0 ? (
            <EmptyState icon={HeartHandshake} title="No sponsors yet" description="When a sponsor enrolls to support you, it will appear here." />
          ) : (
            <ul className="divide-y divide-stone-200 dark:divide-stone-800">
              {sponsorships.slice(0, 4).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="min-w-0 truncate font-medium">{s.institution}</span>
                  <span className="shrink-0 text-xs text-stone-500">
                    {s.supports.map((k) => NEED_LABEL[k]).join(', ')} · {formatDate(s.createdAt)}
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
