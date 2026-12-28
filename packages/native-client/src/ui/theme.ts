import { useColorScheme } from 'react-native';

import type { Theme } from './theme-type';

const light = {
  isDark: false,
  background: '#ffffff',
  groupedBackground: '#f3f2f7',
  card: '#ffffff',
  fill: '#e9e7ef',
  text: '#1a1523',
  textSecondary: '#625c6e',
  textTertiary: '#8a8496',
  separator: '#e2dfe9',
  accent: '#8719e0',
  accentFill: '#8719e0',
  onAccentFill: '#ffffff',
  positive: '#147d64',
  negative: '#cf1124',
  warning: '#8d5a00',
  chartFirst: '#8719e0',
  chartSecond: '#159a78',
} satisfies Theme;

const dark = {
  isDark: true,
  background: '#0f0d13',
  groupedBackground: '#0f0d13',
  card: '#1d1a23',
  fill: '#2f2a38',
  text: '#f4f2f8',
  textSecondary: '#aaa4b6',
  textTertiary: '#7f798c',
  separator: '#322d3b',
  accent: '#cfa6ff',
  accentFill: '#9446ed',
  onAccentFill: '#ffffff',
  positive: '#4fd1ae',
  negative: '#ff8087',
  warning: '#f5c451',
  chartFirst: '#9446ed',
  chartSecond: '#1f9c7c',
} satisfies Theme;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
