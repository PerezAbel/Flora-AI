import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeMode = 'light' | 'dark';
type ThemePreference = ThemeMode | 'default';
export const darkNavigationIconColor = '#A9E7BA';

export const themeColors = {
  dark: { bg: '#101B12', card: '#182317', raised: '#202D20', mint: '#4BB477', muted: '#A6B2AB', text: '#F4F7F4', line: '#304531', orange: '#EE8B36' },
  light: { bg: '#F3F4F6', card: '#FFFFFF', raised: '#EEECE6', mint: '#1E6B3B', muted: '#656A62', text: '#2d2d2d', line: '#DEDAD2', orange: '#B95D16' },
} as const;

type ThemeContextValue = {
  mode: ThemeMode;
  preference: ThemePreference;
  colors: (typeof themeColors)[ThemeMode];
  setMode: (mode: ThemePreference) => void;
  toggle: () => void;
};
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const [preference, setMode] = useState<ThemePreference>('light');
  const systemMode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const mode = preference === 'default' ? systemMode : preference;
  const value = useMemo<ThemeContextValue>(() => ({
    mode,
    preference,
    colors: themeColors[mode],
    setMode,
    toggle: () => setMode(current => (current === 'default' ? systemMode : current) === 'dark' ? 'light' : 'dark'),
  }), [mode, preference, systemMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('ThemeProvider is required');
  return value;
}
