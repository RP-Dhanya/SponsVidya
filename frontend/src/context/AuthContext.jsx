import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ADMIN_ACCOUNT } from '../data/admin';
import { TEST_USERS, withTestRecords } from '../data/testAccounts';
import { api } from '../lib/api';
import { ROLES } from '../lib/constants';
import { hashPassword } from '../lib/hash';
import { load, save } from '../lib/storage';
import { sleep, today, uid } from '../lib/utils';
import { useData } from './DataContext';

// Students and the admin log in through the server (students are stored in MongoDB).
// Sponsor accounts are still stored in the browser until they move to the database.
const USERS_KEY = 'sv-users-v2';
const SESSION_KEY = 'sv-session-v2';
// Server-issued session: { role: 'admin' | 'student', token, expiresAt, student? }
const SERVER_SESSION_KEY = 'sv-server-session';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { addSponsor, upsertStudent } = useData();
  // Only sponsor accounts are kept locally now; older local student accounts are dropped.
  const [users, setUsers] = useState(() =>
    withTestRecords(load(USERS_KEY, []).filter((u) => u.role === 'sponsor'), TEST_USERS),
  );
  const [sessionId, setSessionId] = useState(() => load(SESSION_KEY, null));
  const [serverSession, setServerSession] = useState(() => load(SERVER_SESSION_KEY, null));

  useEffect(() => save(USERS_KEY, users), [users]);
  useEffect(() => save(SESSION_KEY, sessionId), [sessionId]);
  useEffect(() => save(SERVER_SESSION_KEY, serverSession), [serverSession]);

  const serverValid = !!serverSession && new Date(serverSession.expiresAt) > new Date();

  const user = useMemo(() => {
    if (sessionId === 'admin') return serverValid && serverSession.role === 'admin' ? ADMIN_ACCOUNT : null;
    if (sessionId === 'student') {
      if (!serverValid || serverSession.role !== 'student') return null;
      const s = serverSession.student;
      return { id: 'student', role: 'student', name: s.name, email: s.email, profileId: s.id };
    }
    return users.find((u) => u.id === sessionId) ?? null;
  }, [users, sessionId, serverSession, serverValid]);

  function startStudentSession({ token, expiresAt, student }) {
    upsertStudent(student);
    setServerSession({
      role: 'student',
      token,
      expiresAt,
      student: { id: student.id, name: `${student.firstName} ${student.lastName}`.trim(), email: student.email },
    });
    setSessionId('student');
    return { role: 'student' };
  }

  async function login({ role, identifier, password }) {
    if (role === 'admin') {
      const { token, expiresAt } = await api.adminLogin(identifier.trim(), password);
      setServerSession({ role: 'admin', token, expiresAt });
      setSessionId('admin');
      return ADMIN_ACCOUNT;
    }
    if (role === 'student') {
      return startStudentSession(await api.studentLogin(identifier.trim().toLowerCase(), password));
    }

    await sleep(500);
    const found = users.find((u) => u.email === identifier.trim().toLowerCase());
    if (!found || found.passwordHash !== hashPassword(password)) throw new Error('Incorrect email or password.');
    if (found.role !== role) {
      throw new Error(`This account is registered as a ${ROLES[found.role].label.toLowerCase()}. Switch tabs to log in.`);
    }
    setSessionId(found.id);
    return found;
  }

  // Server validation errors carry per-field messages in `err.fields`.
  async function register(role, form) {
    if (role === 'student') {
      const res = await api.studentRegister({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        regNo: form.regNo,
        department: form.department,
        year: Number(form.year),
        cgpa: Number(form.cgpa),
        password: form.password,
      });
      return startStudentSession(res);
    }

    await sleep(600);
    const email = form.email.trim().toLowerCase();
    if (users.some((u) => u.email === email)) {
      throw new Error('An account with this email already exists. Try logging in instead.');
    }
    const name = form.fullName.trim().replace(/\s+/g, ' ');
    const profileId = uid('spn');
    addSponsor({ id: profileId, name, institution: form.institution.trim(), email, phone: form.phone.trim(), joinedAt: today() });
    const newUser = { id: uid('usr'), role, email, passwordHash: hashPassword(form.password), name, profileId };
    setUsers((u) => [...u, newUser]);
    setSessionId(newUser.id);
    return newUser;
  }

  const logout = () => {
    if (serverSession?.role === 'admin') api.adminLogout(serverSession.token).catch(() => {});
    if (serverSession?.role === 'student') api.studentLogout(serverSession.token).catch(() => {});
    setServerSession(null);
    setSessionId(null);
  };

  const tokenFor = (role) => (serverValid && serverSession.role === role && sessionId === role ? serverSession.token : null);

  return (
    <AuthContext.Provider
      value={{ user, adminToken: tokenFor('admin'), studentToken: tokenFor('student'), login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
