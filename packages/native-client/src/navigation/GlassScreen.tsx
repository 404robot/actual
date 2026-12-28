import { use, useEffect, useRef } from 'react';
import type { ComponentRef } from 'react';
import type { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlurTargetView } from 'expo-blur';
import { Stack, useIsFocused } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';

import { useTheme } from '#ui/theme';

import type { GlassScreenProps } from './glass-screen-props';
import { GlassTabBarContext, TAB_BAR_SPACE } from './glass-tab-bar-context';
import { GlassSurface } from './GlassSurface';

/**
 * Puts the header on glass and tells the tab bar what is behind it. On
 * Android a blur needs to be told which view it blurs.
 */
export function GlassScreen({ children }: GlassScreenProps) {
  const theme = useTheme();
  const target = useRef<ComponentRef<typeof View>>(null);
  const tabBar = use(GlassTabBarContext);
  const isFocused = useIsFocused();

  useEffect(() => {
    if (isFocused) {
      tabBar?.setBlurTarget(target);
    }
  }, [isFocused, tabBar]);

  return (
    <>
      <Stack.Screen
        options={{
          headerBackground: () => (
            <GlassSurface blurTarget={target} hasBottomEdge />
          ),
        }}
      />
      <BlurTargetView
        ref={target}
        style={{ flex: 1, backgroundColor: theme.groupedBackground }}
      >
        {children}
      </BlurTargetView>
    </>
  );
}

/** For the scroll view of a screen: keeps its content clear of the bars. */
export function useScrollInsets() {
  const headerHeight = useHeaderHeight();
  const { bottom } = useSafeAreaInsets();
  const isInTabs = use(GlassTabBarContext) != null;
  return {
    contentContainerStyle: {
      paddingTop: headerHeight + 12,
      paddingBottom: bottom + 24 + (isInTabs ? TAB_BAR_SPACE : 0),
    },
    scrollIndicatorInsets: { top: headerHeight },
  };
}
