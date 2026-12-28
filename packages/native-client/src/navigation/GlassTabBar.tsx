import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import * as Haptics from 'expo-haptics';

import { Icon } from '#ui/Icon';
import { Text } from '#ui/Text';
import { useTheme } from '#ui/theme';

import { TAB_BAR_HEIGHT, TAB_BAR_MARGIN } from './glass-tab-bar-context';
import type { BlurTarget } from './glass-tab-bar-context';
import { GlassSurface } from './GlassSurface';
import type { getTabs } from './tabs';

type GlassTabBarProps = {
  tabs: ReturnType<typeof getTabs>;
  selectedRoute: string;
  onSelect: (route: string) => void;
  blurTarget: BlurTarget | null;
};

/** The floating glass tab bar for Android, laid out like the one on iOS. */
export function GlassTabBar({
  tabs,
  selectedRoute,
  onSelect,
  blurTarget,
}: GlassTabBarProps) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const isKeyboardOpen = useIsKeyboardOpen();
  if (isKeyboardOpen) {
    return null;
  }
  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { bottom: bottom + TAB_BAR_MARGIN }]}
    >
      <View
        accessibilityRole="tablist"
        style={[styles.bar, { borderColor: theme.separator }]}
      >
        {blurTarget && <GlassSurface blurTarget={blurTarget} />}
        {tabs.map(({ route, symbol, label }) => {
          const isSelected = route === selectedRoute;
          return (
            <Pressable
              key={route}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                if (!isSelected) {
                  void Haptics.selectionAsync();
                }
                onSelect(route);
              }}
              style={[
                styles.tab,
                isSelected && {
                  backgroundColor: theme.isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(135, 25, 224, 0.1)',
                },
              ]}
            >
              <Icon
                name={symbol}
                size={24}
                color={isSelected ? theme.accent : theme.textSecondary}
              />
              <Text
                variant="caption"
                color={isSelected ? 'accent' : 'textSecondary'}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                maxFontSizeMultiplier={1.2}
                style={isSelected && styles.selectedLabel}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function useIsKeyboardOpen() {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    const subscriptions = [
      Keyboard.addListener('keyboardDidShow', () => setIsOpen(true)),
      Keyboard.addListener('keyboardDidHide', () => setIsOpen(false)),
    ];
    return () => subscriptions.forEach(subscription => subscription.remove());
  }, []);
  return isOpen;
}

const styles = StyleSheet.create({
  container: { position: 'absolute', left: 16, right: 16 },
  bar: {
    height: TAB_BAR_HEIGHT,
    flexDirection: 'row',
    borderRadius: TAB_BAR_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    padding: 5,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TAB_BAR_HEIGHT / 2,
  },
  selectedLabel: { fontWeight: '600' },
});
