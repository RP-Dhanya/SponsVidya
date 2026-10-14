import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

export function useCurrentStudent() {
  const { user } = useAuth();
  const { data } = useData();
  return data.students.find((s) => s.id === user?.profileId) ?? null;
}

export function useCurrentSponsor() {
  const { user } = useAuth();
  const { data } = useData();
  return data.sponsors.find((s) => s.id === user?.profileId) ?? null;
}
