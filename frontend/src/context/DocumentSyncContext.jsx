import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';
import { useData } from './DataContext';

// Keeps each portal in step with the server:
// - student: their own profile and documents
// - sponsor: the student directory (no contact details)
// - admin:   all students with full details, plus every submitted document for the review queue
const REFRESH_MS = 20_000;

const DocumentSyncContext = createContext(null);

export function DocumentSyncProvider({ children }) {
  const { user, adminToken, studentToken, logout } = useAuth();
  const { setStudents, upsertStudent } = useData();
  const [state, setState] = useState({ status: 'loading', error: null, adminDocuments: [] });
  const inFlight = useRef(false);
  // `logout` is recreated on every render; a ref keeps `refresh` stable so the effect doesn't loop.
  const logoutRef = useRef(logout);
  logoutRef.current = logout;

  const role = user?.role;

  const refresh = useCallback(async () => {
    if (!role || inFlight.current) return;
    inFlight.current = true;
    try {
      if (role === 'admin') {
        const [{ students }, { documents }] = await Promise.all([api.adminStudents(adminToken), api.adminDocuments(adminToken)]);
        setStudents(students);
        setState({ status: 'online', error: null, adminDocuments: documents });
      } else if (role === 'student') {
        const { student } = await api.studentMe(studentToken);
        upsertStudent(student);
        setState((s) => ({ ...s, status: 'online', error: null }));
      } else {
        const { students } = await api.studentDirectory();
        setStudents(students);
        setState((s) => ({ ...s, status: 'online', error: null }));
      }
    } catch (err) {
      // An expired admin/student session sends the user back to the login popup.
      if (err.status === 401 && role !== 'sponsor') logoutRef.current();
      setState((s) => ({ ...s, status: 'offline', error: err.message }));
    } finally {
      inFlight.current = false;
    }
  }, [role, adminToken, studentToken, setStudents, upsertStudent]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  return <DocumentSyncContext.Provider value={{ ...state, refresh }}>{children}</DocumentSyncContext.Provider>;
}

export const useDocumentSync = () => useContext(DocumentSyncContext);
