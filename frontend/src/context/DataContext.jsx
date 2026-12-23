import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { toVerification } from '../lib/documents';

// Students, sponsors and sponsorships all come from the server / MongoDB and are only cached here.

// Server student → shape used by the pages (adds `verification` from its documents).
const fromServer = (s) => ({ ...s, verification: toVerification(s.documents ?? []) });
const replaceIfChanged = (prev, next) => (JSON.stringify(next) === JSON.stringify(prev) ? prev : next);

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [students, setStudentList] = useState([]);
  const [sponsors, setSponsorList] = useState([]);
  const [sponsorships, setSponsorshipList] = useState([]);

  // Replace the cached student list (skips the update when nothing changed).
  const setStudents = useCallback(
    (list) => setStudentList((prev) => replaceIfChanged(prev, list.map(fromServer))),
    [],
  );

  // Insert or replace one student, e.g. after the student edits their profile.
  const upsertStudent = useCallback(
    (s) =>
      setStudentList((prev) => {
        const next = fromServer(s);
        return prev.some((x) => x.id === next.id) ? prev.map((x) => (x.id === next.id ? next : x)) : [...prev, next];
      }),
    [],
  );

  const setSponsors = useCallback(
    (list) => setSponsorList((prev) => replaceIfChanged(prev, list)),
    [],
  );

  const upsertSponsor = useCallback(
    (s) =>
      setSponsorList((prev) =>
        prev.some((x) => x.id === s.id) ? prev.map((x) => (x.id === s.id ? s : x)) : [s, ...prev],
      ),
    [],
  );

  const setSponsorships = useCallback(
    (list) => setSponsorshipList((prev) => replaceIfChanged(prev, list)),
    [],
  );

  // Prepend a server-created sponsorship (skips duplicates by id).
  const addSponsorship = useCallback(
    (entry) => setSponsorshipList((prev) => (prev.some((x) => x.id === entry.id) ? prev : [entry, ...prev])),
    [],
  );

  const clearData = useCallback(() => {
    setStudentList([]);
    setSponsorList([]);
    setSponsorshipList([]);
  }, []);

  const data = useMemo(() => ({ students, sponsors, sponsorships }), [students, sponsors, sponsorships]);

  const value = useMemo(
    () => ({ data, setStudents, upsertStudent, setSponsors, upsertSponsor, setSponsorships, addSponsorship, clearData }),
    [data, setStudents, upsertStudent, setSponsors, upsertSponsor, setSponsorships, addSponsorship, clearData],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
