import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';
import { useData } from './DataContext';

// Keeps each portal in step with the server:
// - student: their own profile, documents and sponsorships
// - sponsor: the student directory (no contact details), own profile and own sponsorships
// - admin:   all students, documents, sponsors and sponsorships
const REFRESH_MS = 20_000;

const DocumentSyncContext = createContext(null);

export function DocumentSyncProvider({ children }) {
  const { user, adminToken, studentToken, sponsorToken, logout } = useAuth();
  const { setStudents, upsertStudent, setSponsors, upsertSponsor, setSponsorships } = useData();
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
        const [{ students }, { documents }, { sponsors }, { sponsorships }] = await Promise.all([
          api.adminStudents(adminToken),
          api.adminDocuments(adminToken),
          api.adminSponsors(adminToken),
          api.adminSponsorships(adminToken),
        ]);
        setStudents(students);
        setSponsors(sponsors);
        setSponsorships(sponsorships);
        setState({ status: 'online', error: null, adminDocuments: documents });
      } else if (role === 'student') {
        const [{ student }, { sponsorships }] = await Promise.all([
          api.studentMe(studentToken),
          api.studentSponsorships(studentToken),
        ]);
        upsertStudent(student);
        setSponsorships(sponsorships);
        setState((s) => ({ ...s, status: 'online', error: null }));
      } else {
        const [{ students }, { sponsor }, { sponsorships }] = await Promise.all([
          api.studentDirectory(),
          api.sponsorMe(sponsorToken),
          api.sponsorSponsorships(sponsorToken),
        ]);
        setStudents(students);
        upsertSponsor(sponsor);
        setSponsorships(sponsorships);
        setState((s) => ({ ...s, status: 'online', error: null }));
      }
    } catch (err) {
      // An expired session sends the user back to the login popup.
      if (err.status === 401) logoutRef.current();
      setState((s) => ({ ...s, status: 'offline', error: err.message }));
    } finally {
      inFlight.current = false;
    }
  }, [role, adminToken, studentToken, sponsorToken, setStudents, upsertStudent, setSponsors, upsertSponsor, setSponsorships]);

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
