import { useCallback, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, BadgeCheck, EyeOff, FileCheck2, HandHeart, Phone, UserPlus, Users } from 'lucide-react';
import AuthModal from '../components/AuthModal';
import { Logo, ThemeToggle } from '../components/brand';
import { Button, Card } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { COLLEGE, LAYERS, LAYER_META, NEEDS, ROLES } from '../lib/constants';

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  const paramRole = params.get('login');
  // The login popup opens automatically for visitors who aren't signed in.
  const [modal, setModal] = useState(() => ({
    open: !user,
    role: ROLES[paramRole] ? paramRole : 'student',
    mode: 'login',
  }));

  const openModal = (role = 'student', mode = 'login') => setModal({ open: true, role, mode });
  const closeModal = useCallback(() => {
    setModal((m) => ({ ...m, open: false }));
    if (params.has('login')) setParams({}, { replace: true });
  }, [params, setParams]);

  const handleSuccess = (u) => {
    const from = location.state?.from;
    navigate(from && from.startsWith(ROLES[u.role].home) ? from : ROLES[u.role].home, { replace: true });
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Soft colour blobs give the translucent popup something to blur. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-purple-400/30 blur-3xl dark:bg-purple-600/20" />
        <div className="absolute top-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-amber-300/40 blur-3xl dark:bg-amber-600/15" />
        <div className="absolute top-[38rem] left-1/3 h-80 w-80 rounded-full bg-rose-300/30 blur-3xl dark:bg-rose-700/15" />
      </div>

      <header className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm font-medium text-stone-600 md:flex dark:text-stone-300">
          <a href="#how" className="hover:text-stone-900 dark:hover:text-white">How it works</a>
          <a href="#verification" className="hover:text-stone-900 dark:hover:text-white">Verification</a>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Button onClick={() => navigate(ROLES[user.role].home)}>
              My dashboard <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={() => openModal()}>Log in</Button>
          )}
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-10 pb-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-700/20 bg-white/50 px-3 py-1 text-xs font-semibold text-purple-800 dark:border-purple-400/20 dark:bg-white/5 dark:text-purple-300">
              <BadgeCheck className="h-3.5 w-3.5" /> Every student verified by {COLLEGE.short}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Help a {COLLEGE.short} student <span className="text-purple-700 dark:text-purple-400">continue their education.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-stone-600 dark:text-stone-300">
              SponsVidya connects sponsors with verified students of {COLLEGE.name} who need help with fees, a laptop,
              hostel or mess charges. The college coordinates every sponsorship directly.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => openModal('sponsor', 'register')}>
                <HandHeart className="h-5 w-5" /> Become a sponsor
              </Button>
              <Button size="lg" variant="secondary" onClick={() => openModal('student', 'register')}>
                <UserPlus className="h-5 w-5" /> I’m a student
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:pl-12">
            {NEEDS.map(({ key, label, icon: Icon }) => (
              <Card key={key} className="p-6">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
                  <Icon className="h-6 w-6" />
                </span>
                <p className="mt-4 text-lg font-semibold">{label}</p>
                <p className="text-sm text-stone-500 dark:text-stone-400">Sponsor a student’s {label.toLowerCase()}</p>
              </Card>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-7xl scroll-mt-8 px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight">How it works</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              { icon: FileCheck2, title: 'Students register & get verified', body: 'Students upload their Aadhaar card, college registration form and income certificate. The college admin verifies each one.' },
              { icon: Users, title: 'Sponsors choose a student', body: 'Sponsors see verified students with their CGPA and the help they need — fees, laptop, hostel or mess — and enroll to support them.' },
              { icon: Phone, title: 'The college takes it from there', body: 'The scholarship cell contacts the sponsor to complete the support. More than one sponsor can help the same student.' },
            ].map(({ icon: Icon, title, body }, i) => (
              <Card key={title} className="p-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-purple-700 text-white dark:bg-purple-500 dark:text-stone-950">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-sm font-semibold text-stone-400">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">{body}</p>
              </Card>
            ))}
          </div>
        </section>

        <section id="verification" className="mx-auto max-w-7xl scroll-mt-8 px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight">Three documents, verified by the college</h2>
            <p className="mt-3 text-stone-600 dark:text-stone-300">
              A student shows as <b>Pending</b> until the admin has verified all three documents, then receives a{' '}
              <b>Verified</b> badge.
            </p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {LAYERS.map((layer, i) => {
              const { long, desc, icon: Icon } = LAYER_META[layer];
              return (
                <Card key={layer} className="p-6">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    <Icon className="h-6 w-6" />
                  </span>
                  <p className="mt-4 text-xs font-semibold tracking-wide text-stone-400 uppercase">Document {i + 1}</p>
                  <h3 className="mt-1 font-semibold">{long}</h3>
                  <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">{desc}</p>
                </Card>
              );
            })}
          </div>
          <Card className="mt-5 flex items-start gap-3 p-5">
            <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-purple-700 dark:text-purple-400" />
            <p className="text-sm text-stone-600 dark:text-stone-300">
              <span className="font-semibold text-stone-800 dark:text-stone-100">Privacy first.</span> Sponsors see only a
              student’s name, register number, department, year, CGPA and the help they need. Documents and contact
              details are seen only by the college.
            </p>
          </Card>
        </section>
      </main>

      <footer className="border-t border-beige-300/70 dark:border-stone-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 text-sm text-stone-500 sm:flex-row sm:justify-between sm:px-6 lg:px-8 dark:text-stone-400">
          <p>© {new Date().getFullYear()} SponsVidya · {COLLEGE.name}</p>
          <button onClick={() => openModal('admin')} className="text-left underline hover:text-stone-800 dark:hover:text-stone-200">
            College admin login
          </button>
        </div>
      </footer>

      <AuthModal
        open={modal.open}
        initialRole={modal.role}
        initialMode={modal.mode}
        onClose={closeModal}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
