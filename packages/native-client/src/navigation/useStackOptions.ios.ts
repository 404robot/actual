import { isLiquidGlassAvailable } from 'expo-glass-effect';
import type { NativeStackNavigationOptions } from 'expo-router/native-stack';

import { useTheme } from '#ui/theme';

/**
 * Content scrolls under the navigation bar. From iOS 26 on the system draws
 * its controls on Liquid Glass; a blur effect on the bar would turn that off,
 * so only older versions get one.
 */
export function useStackOptions(): NativeStackNavigationOptions {
  const theme = useTheme();
  return {
    headerTransparent: true,
    headerBlurEffect: isLiquidGlassAvailable()
      ? undefined
      : 'systemChromeMaterial',
    headerTintColor: theme.accent,
    headerTitleStyle: { color: theme.text },
    headerLargeTitleStyle: { color: theme.text },
    headerLargeStyle: { backgroundColor: 'transparent' },
    contentStyle: { backgroundColor: theme.groupedBackground },
  };
}
