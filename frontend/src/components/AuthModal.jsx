import { useEffect, useState } from 'react';
import { Eye, EyeOff, GraduationCap, HandHeart, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { COLLEGE, DEPARTMENTS, ROLES, YEARS } from '../lib/constants';
import { cx } from '../lib/utils';
import { hasErrors, isCgpa, isEmail, isPhone, isRegNo, validatePassword } from '../lib/validation';
import { Logo } from './brand';
import { Alert, Button, Checkbox, Field, Input, Select } from './ui';

const ROLE_TABS = [
  { value: 'student', label: 'Student', icon: GraduationCap },
  { value: 'sponsor', label: 'Sponsor', icon: HandHeart },
  { value: 'admin', label: 'Admin', icon: ShieldCheck },
];

// Inputs on the glass panel are slightly more transparent than elsewhere.
const glassInput = 'bg-white/60 dark:bg-stone-950/40';

export default function AuthModal({ open, onClose, onSuccess, initialRole = 'student', initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState(initialRole);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setRole(initialRole);
    }
  }, [open, initialMode, initialRole]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  // There is one built-in admin account, so admins can only log in.
  const isLogin = mode === 'login' || role === 'admin';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-stone-900/15 backdrop-blur-[3px] dark:bg-black/40" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isLogin ? 'Log in' : 'Create an account'}
        className="relative max-h-[94vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/60 bg-white/35 p-5 shadow-2xl shadow-stone-900/20 backdrop-blur-2xl sm:p-8 dark:border-white/10 dark:bg-stone-900/45"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-stone-600 hover:bg-white/50 dark:text-stone-300 dark:hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>

        <Logo />
        <h2 className="mt-5 text-2xl font-bold tracking-tight">{isLogin ? 'Welcome back' : 'Create your account'}</h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
          {isLogin ? 'Log in to your portal.' : `Join the ${COLLEGE.name} sponsorship network.`}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-1 rounded-2xl bg-stone-900/5 p-1 dark:bg-white/5" role="tablist" aria-label="Account type">
          {ROLE_TABS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              role="tab"
              aria-selected={role === value}
              onClick={() => setRole(value)}
              className={cx(
                'flex flex-col items-center gap-1 rounded-xl py-2.5 text-xs font-medium transition sm:text-sm',
                role === value
                  ? 'bg-white/90 text-purple-800 shadow-sm dark:bg-stone-800/90 dark:text-purple-300'
                  : 'text-stone-600 hover:bg-white/40 dark:text-stone-300 dark:hover:bg-white/5',
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div className="mt-5">
          {isLogin ? (
            <LoginForm key={`login-${role}`} role={role} onSuccess={onSuccess} />
          ) : (
            <RegisterForm key={`reg-${role}`} role={role} onSuccess={onSuccess} />
          )}
        </div>

        <div className="mt-6 border-t border-stone-900/10 pt-5 text-center text-sm dark:border-white/10">
          {role === 'admin' ? (
            <span className="text-stone-600 dark:text-stone-300">Admin access is managed by the college.</span>
          ) : isLogin ? (
            <>
              <span className="text-stone-600 dark:text-stone-300">New to SponsVidya?</span>{' '}
              <button onClick={() => setMode('register')} className="font-semibold text-purple-800 hover:underline dark:text-purple-300">
                Create a new {ROLES[role].label.toLowerCase()} account
              </button>
            </>
          ) : (
            <>
              <span className="text-stone-600 dark:text-stone-300">Already have an account?</span>{' '}
              <button onClick={() => setMode('login')} className="font-semibold text-purple-800 hover:underline dark:text-purple-300">
                Log in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PasswordInput({ error, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? 'text' : 'password'} error={error} className={cx(glassInput, 'pr-10')} {...props} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center text-stone-500"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const set = (name) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((s) => ({ ...s, [name]: v }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };
  return { values, setValues, errors, setErrors, set };
}

function LoginForm({ role, onSuccess }) {
  const { login } = useAuth();
  const { values, errors, setErrors, set } = useForm({ identifier: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const isAdmin = role === 'admin';

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!values.identifier.trim()) errs.identifier = isAdmin ? 'Username is required.' : 'Email is required.';
    else if (!isAdmin && !isEmail(values.identifier)) errs.identifier = 'Enter a valid email address.';
    if (!values.password) errs.password = 'Password is required.';
    setErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    setServerError('');
    try {
      const user = await login({ role, ...values });
      onSuccess(user);
    } catch (err) {
      setServerError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {serverError && <Alert tone="error">{serverError}</Alert>}
      <Field label={isAdmin ? 'Admin username' : 'Email'} htmlFor="login-id" error={errors.identifier}>
        <Input
          id="login-id"
          type={isAdmin ? 'text' : 'email'}
          autoComplete={isAdmin ? 'username' : 'email'}
          placeholder={isAdmin ? 'admin' : 'you@example.com'}
          value={values.identifier}
          onChange={set('identifier')}
          error={errors.identifier}
          className={glassInput}
        />
      </Field>
      <Field label="Password" htmlFor="login-password" error={errors.password}>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={values.password}
          onChange={set('password')}
          error={errors.password}
        />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={submitting}>
        Log in as {ROLES[role].label}
      </Button>
    </form>
  );
}

const REGISTER_DEFAULTS = {
  fullName: '', email: '', phone: '', password: '', confirm: '', consent: false,
  regNo: '', department: '', year: '', cgpa: '',
  institution: '',
};

function validateRegister(role, v) {
  const e = {};
  if (v.fullName.trim().length < 3) e.fullName = 'Enter your full name.';
  if (!v.email.trim()) e.email = 'Email is required.';
  else if (!isEmail(v.email)) e.email = 'Enter a valid email address.';
  if (!v.phone.trim()) e.phone = 'Phone number is required.';
  else if (!isPhone(v.phone)) e.phone = 'Enter a valid 10-digit Indian mobile number.';
  if (role === 'student') {
    if (!isRegNo(v.regNo)) e.regNo = 'Enter your college register number (6–15 letters/digits).';
    if (!v.department) e.department = 'Select your department.';
    if (!v.year) e.year = 'Select your year.';
    if (!isCgpa(v.cgpa)) e.cgpa = 'Enter a CGPA between 0 and 10.';
  } else if (v.institution.trim().length < 2) {
    e.institution = 'Enter your institution or organisation name.';
  }
  validatePassword(v, e);
  if (!v.consent) e.consent = 'Please accept to continue.';
  return e;
}

function RegisterForm({ role, onSuccess }) {
  const { register } = useAuth();
  const { values, errors, setErrors, set } = useForm(REGISTER_DEFAULTS);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  async function submit(e) {
    e.preventDefault();
    const errs = validateRegister(role, values);
    setErrors(errs);
    if (hasErrors(errs)) return;
    setSubmitting(true);
    setServerError('');
    try {
      const user = await register(role, values);
      onSuccess(user);
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length) setErrors(err.fields);
      setServerError(err.message);
      setSubmitting(false);
    }
  }

  const field = (name, label, { hint, ...props } = {}) => (
    <Field label={label} htmlFor={`reg-${name}`} error={errors[name]} required hint={hint}>
      <Input id={`reg-${name}`} value={values[name]} onChange={set(name)} error={errors[name]} className={glassInput} {...props} />
    </Field>
  );

  const consentText =
    role === 'student'
      ? 'I agree that sponsors may see my name, register number, department, year, CGPA and the help I need — never my contact details or documents.'
      : `I agree that the ${COLLEGE.name} scholarship cell may contact me about the support I enroll for.`;

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {serverError && <Alert tone="error">{serverError}</Alert>}

      {field('fullName', 'Full name', { autoComplete: 'name', placeholder: role === 'student' ? 'As in college records' : 'Your name' })}
      {role === 'sponsor' && field('institution', 'Institution / organisation name', { autoComplete: 'organization' })}
      {field('email', 'Email ID', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}
      {field('phone', 'Phone number', { type: 'tel', inputMode: 'numeric', maxLength: 10, placeholder: '98XXXXXXXX', autoComplete: 'tel' })}

      {role === 'student' && (
        <>
          {field('regNo', 'College register number')}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Department" htmlFor="reg-department" error={errors.department} required>
              <Select id="reg-department" value={values.department} onChange={set('department')} error={errors.department} className={glassInput}>
                <option value="">Select</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </Select>
            </Field>
            <Field label="Year" htmlFor="reg-year" error={errors.year} required>
              <Select id="reg-year" value={values.year} onChange={set('year')} error={errors.year} className={glassInput}>
                <option value="">Select</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          {field('cgpa', 'Current CGPA', { type: 'number', step: '0.01', min: 0, max: 10, inputMode: 'decimal' })}
        </>
      )}

      <Field label="Password" htmlFor="reg-password" error={errors.password} required hint="At least 8 characters with a letter and a number.">
        <PasswordInput id="reg-password" autoComplete="new-password" value={values.password} onChange={set('password')} error={errors.password} />
      </Field>
      <Field label="Confirm password" htmlFor="reg-confirm" error={errors.confirm} required>
        <PasswordInput id="reg-confirm" autoComplete="new-password" value={values.confirm} onChange={set('confirm')} error={errors.confirm} />
      </Field>

      <Checkbox label={consentText} checked={values.consent} onChange={set('consent')} error={errors.consent} />

      <Button type="submit" size="lg" className="w-full" loading={submitting}>
        Create {ROLES[role].label.toLowerCase()} account
      </Button>
    </form>
  );
}
