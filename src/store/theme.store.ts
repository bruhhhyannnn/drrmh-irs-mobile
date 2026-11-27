import { colorScheme } from 'nativewind';
import { create } from 'zustand';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  getResolvedTheme: () => 'light' | 'dark'; // always returns actual current theme
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: colorScheme.get() ?? 'system',

  // Always reads live from nativewind — no stale state
  getResolvedTheme: () => colorScheme.get() ?? 'light',

  setTheme: (theme) => {
    colorScheme.set(theme);
    set({ theme });
  },

  toggleTheme: () =>
    set((state) => {
      const resolved = colorScheme.get() ?? 'light'; // live value
      const next = resolved === 'light' ? 'dark' : 'light';
      colorScheme.set(next);
      return { theme: next };
    }),
}));
