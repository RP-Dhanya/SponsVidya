import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TEST_DATA, withTestRecords } from '../data/testAccounts';
import { toVerification } from '../lib/documents';
import { load, save } from '../lib/storage';
import { today, uid } from '../lib/utils';

// Students (accounts, profiles, document status) come from the server / MongoDB and are only
// cached here. Sponsors and sponsor enrollments are still stored in the browser for now.
const DATA_KEY = 'sv-data-v2';
const LOCAL_EMPTY = { sponsors: [], sponsorships: [] };

// Server student → shape used by the pages (adds `verification` from its documents).
const fromServer = (s) => ({ ...s, verification: toVerification(s.documents ?? []) });

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [local, setLocal] = useState(() => {
    const saved = load(DATA_KEY, LOCAL_EMPTY);
    return {
      sponsors: withTestRecords(saved.sponsors ?? [], TEST_DATA.sponsors),
      sponsorships: saved.sponsorships ?? [],
    };
  });
  const [students, setStudentList] = useState([]);

  useEffect(() => save(DATA_KEY, local), [local]);

  // Replace the cached student list (skips the update when nothing changed).
  const setStudents = useCallback(
    (list) =>
      setStudentList((prev) => {
        const next = list.map(fromServer);
        return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
      }),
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

  const updateSponsor = useCallback(
    (id, patch) => setLocal((d) => ({ ...d, sponsors: d.sponsors.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
    [],
  );
  const addSponsor = useCallback((sponsor) => setLocal((d) => ({ ...d, sponsors: [...d.sponsors, sponsor] })), []);

  // A sponsor's commitment to help one student with one or more needs.
  // Several sponsors may enroll for the same student.
  const addSponsorship = useCallback(
    (entry) =>
      setLocal((d) => ({
        ...d,
        sponsorships: [{ id: uid('sh'), createdAt: today(), ...entry }, ...d.sponsorships],
      })),
    [],
  );

  const data = useMemo(() => ({ ...local, students }), [local, students]);

  const value = useMemo(
    () => ({ data, setStudents, upsertStudent, updateSponsor, addSponsor, addSponsorship }),
    [data, setStudents, upsertStudent, updateSponsor, addSponsor, addSponsorship],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
