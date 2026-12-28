import { Pressable, StyleSheet } from 'react-native';

import { Symbol } from '#ui/Symbol';
import { useTheme } from '#ui/theme';

import type { HeaderAction } from './header-action';

export function HeaderButton({
  label,
  symbol,
  onPress,
  isPrimary = false,
  isDisabled = false,
}: HeaderAction) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.button,
        isPrimary && { backgroundColor: theme.accentFill },
        (pressed || isDisabled) && styles.faded,
      ]}
    >
      <Symbol
        name={symbol}
        size={24}
        color={isPrimary ? theme.onAccentFill : theme.accent}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faded: { opacity: 0.4 },
});
