import { createContext, useContext, useEffect, useState } from 'react';
import { save } from '../lib/storage';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  // index.html already applied the saved/system theme before paint; start from that.
  const [theme, setTheme] = useState(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    save('sv-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
