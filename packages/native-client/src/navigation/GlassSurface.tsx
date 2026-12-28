import { StyleSheet, View } from 'react-native';

import { BlurView } from 'expo-blur';

import { useTheme } from '#ui/theme';

import type { BlurTarget } from './glass-tab-bar-context';

type GlassSurfaceProps = {
  blurTarget: BlurTarget;
  hasBottomEdge?: boolean;
};

/**
 * Frosted glass for Android. Below Android 12 there is no fast blur, and the
 * tint alone has to keep the text on top readable.
 */
export function GlassSurface({
  blurTarget,
  hasBottomEdge = false,
}: GlassSurfaceProps) {
  const theme = useTheme();
  return (
    <View style={StyleSheet.absoluteFill}>
      <BlurView
        blurTarget={blurTarget}
        blurMethod="dimezisBlurViewSdk31Plus"
        intensity={70}
        tint={theme.isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: theme.isDark
              ? 'rgba(29, 26, 35, 0.6)'
              : 'rgba(255, 255, 255, 0.6)',
          },
          hasBottomEdge && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: theme.separator,
          },
        ]}
      />
    </View>
  );
}
