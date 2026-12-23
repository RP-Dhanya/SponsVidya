import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ADMIN_ACCOUNT } from '../data/admin';
import { api } from '../lib/api';
import { load, save } from '../lib/storage';
import { useData } from './DataContext';

// All accounts (admin, student, sponsor) log in through the server (students and sponsors live in MongoDB).
// Server-issued session: { role: 'admin' | 'student' | 'sponsor', token, expiresAt, student?, sponsor? }
const SERVER_SESSION_KEY = 'sv-server-session';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { upsertStudent, upsertSponsor, clearData } = useData();
  const [serverSession, setServerSession] = useState(() => load(SERVER_SESSION_KEY, null));

  useEffect(() => save(SERVER_SESSION_KEY, serverSession), [serverSession]);

  const serverValid = !!serverSession && new Date(serverSession.expiresAt) > new Date();

  const user = useMemo(() => {
    if (!serverValid) return null;
    if (serverSession.role === 'admin') return ADMIN_ACCOUNT;
    if (serverSession.role === 'student' && serverSession.student) {
      const s = serverSession.student;
      return { id: 'student', role: 'student', name: s.name, email: s.email, profileId: s.id };
    }
    if (serverSession.role === 'sponsor' && serverSession.sponsor) {
      const s = serverSession.sponsor;
      return { id: 'sponsor', role: 'sponsor', name: s.name, email: s.email, profileId: s.id };
    }
    return null;
  }, [serverSession, serverValid]);

  function startStudentSession({ token, expiresAt, student }) {
    clearData();
    upsertStudent(student);
    setServerSession({
      role: 'student',
      token,
      expiresAt,
      student: { id: student.id, name: `${student.firstName} ${student.lastName}`.trim(), email: student.email },
    });
    return { role: 'student' };
  }

  function startSponsorSession({ token, expiresAt, sponsor }) {
    clearData();
    upsertSponsor(sponsor);
    setServerSession({
      role: 'sponsor',
      token,
      expiresAt,
      sponsor: { id: sponsor.id, name: sponsor.name, email: sponsor.email },
    });
    return { role: 'sponsor' };
  }

  async function login({ role, identifier, password }) {
    if (role === 'admin') {
      const { token, expiresAt } = await api.adminLogin(identifier.trim(), password);
      clearData();
      setServerSession({ role: 'admin', token, expiresAt });
      return ADMIN_ACCOUNT;
    }
    if (role === 'student') {
      return startStudentSession(await api.studentLogin(identifier.trim().toLowerCase(), password));
    }
    return startSponsorSession(await api.sponsorLogin(identifier.trim().toLowerCase(), password));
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
    const res = await api.sponsorRegister({
      fullName: form.fullName,
      institution: form.institution,
      email: form.email,
      phone: form.phone,
      password: form.password,
    });
    return startSponsorSession(res);
  }

  const logout = () => {
    if (serverSession?.role === 'admin') api.adminLogout(serverSession.token).catch(() => {});
    if (serverSession?.role === 'student') api.studentLogout(serverSession.token).catch(() => {});
    if (serverSession?.role === 'sponsor') api.sponsorLogout(serverSession.token).catch(() => {});
    setServerSession(null);
    clearData();
  };

  const tokenFor = (role) => (serverValid && serverSession.role === role ? serverSession.token : null);

  return (
    <AuthContext.Provider
      value={{
        user,
        adminToken: tokenFor('admin'),
        studentToken: tokenFor('student'),
        sponsorToken: tokenFor('sponsor'),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
