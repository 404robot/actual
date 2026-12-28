import type { ReactNode } from 'react';
import { RefreshControl, ScrollView } from 'react-native';

import { useTheme } from '#ui/theme';

import { GlassScreen, useScrollInsets } from './GlassScreen';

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
  return (
    <GlassScreen>
      <ScrollView
        {...insets}
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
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
