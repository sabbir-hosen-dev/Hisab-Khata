import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const ThemeContext = createContext(null)
export const useTheme = () => useContext(ThemeContext)
const read = (k, d) => { try { return localStorage.getItem(k) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, v) } catch { /* storage unavailable */ } }

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => read('hk_theme', 'light'))
  const [hideBalance, setHide] = useState(() => read('hk_hide_bal', 'false') === 'true')
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#064e3b' : '#059669')
    write('hk_theme', theme)
  }, [theme])
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])
  const toggleHideBalance = useCallback(() => setHide((h) => { write('hk_hide_bal', String(!h)); return !h }), [])
  const value = useMemo(() => ({ theme, toggleTheme, hideBalance, toggleHideBalance }), [theme, toggleTheme, hideBalance, toggleHideBalance])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
