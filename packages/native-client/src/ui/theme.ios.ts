import { DynamicColorIOS, PlatformColor, useColorScheme } from 'react-native';

import type { Theme } from './theme-type';

// System colors, so that increased contrast, elevated surfaces and future
// iOS versions are taken care of. Only the brand and money colors are ours.
const colors = {
  background: PlatformColor('systemBackground'),
  groupedBackground: PlatformColor('systemGroupedBackground'),
  card: PlatformColor('secondarySystemGroupedBackground'),
  fill: PlatformColor('tertiarySystemFill'),
  text: PlatformColor('label'),
  textSecondary: PlatformColor('secondaryLabel'),
  textTertiary: PlatformColor('tertiaryLabel'),
  separator: PlatformColor('separator'),
  accent: DynamicColorIOS({
    light: '#8719e0',
    dark: '#c48bff',
    highContrastLight: '#6200ad',
    highContrastDark: '#dcbcff',
  }),
  accentFill: DynamicColorIOS({ light: '#8719e0', dark: '#9446ed' }),
  onAccentFill: '#ffffff',
  positive: DynamicColorIOS({ light: '#147d64', dark: '#4fd1ae' }),
  negative: DynamicColorIOS({ light: '#cf1124', dark: '#ff8087' }),
  warning: DynamicColorIOS({ light: '#8d5a00', dark: '#f5c451' }),
  chartFirst: DynamicColorIOS({ light: '#8719e0', dark: '#9446ed' }),
  chartSecond: DynamicColorIOS({ light: '#159a78', dark: '#1f9c7c' }),
} satisfies Omit<Theme, 'isDark'>;

const light = { ...colors, isDark: false };
const dark = { ...colors, isDark: true };

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
