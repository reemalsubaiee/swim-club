import { useColorScheme } from 'react-native';

/* shadcn/ui design tokens (zinc-slate neutrals, pool-blue primary), as hex for React Native */
const light = {
  background: '#F7F9FB', foreground: '#0F172A', card: '#FFFFFF', popover: '#FFFFFF',
  primary: '#0A7AAD', primaryFg: '#FFFFFF', secondary: '#EEF2F6', secondaryFg: '#1E293B',
  muted: '#F1F5F9', mutedFg: '#64748B', accent: '#E6F4FB', accentFg: '#075985',
  destructive: '#DC2626', destructiveFg: '#FFFFFF', success: '#15803D', successSoft: '#E7F7EE',
  warning: '#B45309', warningSoft: '#FEF3E2', border: '#E2E8F0', input: '#D5DEE8', ring: '#0EA5E9',
  page: '#DDE2E8', overlay: 'rgba(2,8,23,0.55)',
};
export type Colors = typeof light;
const dark: Colors = {
  background: '#060B16', foreground: '#F8FAFC', card: '#0D1424', popover: '#111A2C',
  primary: '#38BDF8', primaryFg: '#06121F', secondary: '#1A2335', secondaryFg: '#F1F5F9',
  muted: '#141C2C', mutedFg: '#94A3B8', accent: '#0C2A3B', accentFg: '#BAE6FD',
  destructive: '#F87171', destructiveFg: '#06121F', success: '#4ADE80', successSoft: '#0E2A1C',
  warning: '#FBBF24', warningSoft: '#2A1F0A', border: '#1E293B', input: '#263247', ring: '#38BDF8',
  page: '#03060C', overlay: 'rgba(0,0,0,0.65)',
};

export const RADIUS = 12;

export function useTheme() {
  const dark_ = useColorScheme() === 'dark';
  return { c: dark_ ? dark : light, dark: dark_ };
}

export type Weight = '400' | '500' | '600' | '700';
const FONTS = {
  en: { '400': 'Geist_400Regular', '500': 'Geist_500Medium', '600': 'Geist_600SemiBold', '700': 'Geist_700Bold' },
  ar: { '400': 'IBMPlexSansArabic_400Regular', '500': 'IBMPlexSansArabic_500Medium', '600': 'IBMPlexSansArabic_600SemiBold', '700': 'IBMPlexSansArabic_700Bold' },
};
export const fontFor = (lang: 'en' | 'ar', w: Weight) => FONTS[lang][w];
