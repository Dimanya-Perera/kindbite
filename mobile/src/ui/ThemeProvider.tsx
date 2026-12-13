import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { palette } from './theme';

const light = { ...palette, surface: palette.white, primaryText: palette.forest };
const dark: typeof light = {
  ...light, surface: '#15221C', primaryText: '#9CE3AC', tealInk: '#E5F2E9',
  mutedOlive: '#BCCDC1', captionSlate: '#B1C5B8', cream: '#27372B',
  cardBorder: '#43594A', chromeBorder: '#384D40', warmBorder: '#536449',
  navSurface: '#25372D', softNeutral: '#213128', softBorder: '#455D4E',
  petSage: '#304638', petLeaf: '#3A513E', petSand: '#4A402A',
  mint: '#294636', mintBorder: '#497958', divider: '#34483C',
  dangerTint: '#3F272B', dangerBorder: '#794A51', danger: '#FFADB1',
};
const Theme = createContext({ colors: light, isDark: false, toggle: () => {} });
const key = 'kindbite.appearance';
export function ThemeProvider({ children }: PropsWithChildren) {
  const [isDark, setDark] = useState(false);
  const touched = useRef(false);
  const latest = useRef(false);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key).then(value => {
      if (active && !touched.current) { latest.current = value === 'dark'; setDark(latest.current); }
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  function toggle() {
    touched.current = true;
    const next = !latest.current;
    latest.current = next;
    setDark(next);
    writes.current = writes.current.then(() => AsyncStorage.setItem(key, next ? 'dark' : 'light')).catch(() => {});
  }
  return <Theme.Provider value={{ colors: isDark ? dark : light, isDark, toggle }}>
    <StatusBar style={isDark ? 'light' : 'dark'} />{children}
  </Theme.Provider>;
}
export const useTheme = () => useContext(Theme);
export function themedStyles<T>(make: (colors: typeof light) => T) {
  const styles = { light: make(light), dark: make(dark) };
  return function useStyles() { return styles[useTheme().isDark ? 'dark' : 'light']; };
}
