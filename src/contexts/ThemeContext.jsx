import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

const read = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => read('hk_theme', 'light'));
  const [hideBalance, setHideBalance] = useState(() => read('hk_hide_bal', 'false') === 'true');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('hk_theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('hk_hide_bal', String(hideBalance));
    } catch {
      /* ignore */
    }
  }, [hideBalance]);

  const toggleTheme = () => setTheme((p) => (p === 'light' ? 'dark' : 'light'));
  const toggleHideBalance = () => setHideBalance((p) => !p);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, hideBalance, toggleHideBalance }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
