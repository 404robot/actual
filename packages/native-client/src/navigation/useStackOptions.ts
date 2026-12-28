import type { NativeStackNavigationOptions } from 'expo-router/native-stack';

import { useTheme } from '#ui/theme';

/** Android has no glass bars of its own; `GlassScreen` draws the glass. */
export function useStackOptions(): NativeStackNavigationOptions {
  const theme = useTheme();
  return {
    headerTransparent: true,
    headerShadowVisible: false,
    headerTintColor: theme.accent,
    headerTitleStyle: { color: theme.text, fontWeight: '600' },
    contentStyle: { backgroundColor: theme.groupedBackground },
  };
}
