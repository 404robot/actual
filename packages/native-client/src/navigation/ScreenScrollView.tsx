import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { RefreshControl, ScrollView } from 'react-native';

import { useTheme } from '#ui/theme';

import { GlassScreen, useScrollInsets } from './GlassScreen';

// Longer than a screen takes to slide in and its keyboard to open
const TRANSITION_MS = 1500;

type ScreenScrollViewProps = {
  children: ReactNode;
  onRefresh?: () => void;
  isRefreshing?: boolean;
};

/** A whole screen of sections that scrolls under the glass bars. */
export function ScreenScrollView({
  children,
  onRefresh,
  isRefreshing = false,
}: ScreenScrollViewProps) {
  const theme = useTheme();
  const { contentContainerStyle, ...insets } = useScrollInsets();
  // While the screen is still moving, room for the keyboard is measured from
  // the wrong place and the content ends up scrolled away
  const [isSettled, setIsSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsSettled(true), TRANSITION_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <GlassScreen>
      <ScrollView
        {...insets}
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets={isSettled}
        style={{ flex: 1, backgroundColor: theme.groupedBackground }}
        refreshControl={
          onRefresh && (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={theme.accent}
              colors={[String(theme.accent)]}
              progressViewOffset={contentContainerStyle.paddingTop}
            />
          )
        }
      >
        {children}
      </ScrollView>
    </GlassScreen>
  );
}
