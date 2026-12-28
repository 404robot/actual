import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { Text } from './Text';
import { useTheme } from './theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'filled' | 'tinted' | 'plain';
  isBusy?: boolean;
  isDisabled?: boolean;
  isDestructive?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'filled',
  isBusy = false,
  isDisabled = false,
  isDestructive = false,
}: ButtonProps) {
  const theme = useTheme();
  const isOff = isDisabled || isBusy;
  const isFilled = variant === 'filled';
  const textColor = isFilled
    ? 'onAccentFill'
    : isDestructive
      ? 'negative'
      : 'accent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isOff, busy: isBusy }}
      disabled={isOff}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isFilled && { backgroundColor: theme.accentFill },
        variant === 'tinted' && { backgroundColor: theme.fill },
        (pressed || isDisabled) && styles.faded,
      ]}
    >
      {isBusy ? (
        <ActivityIndicator color={theme[textColor]} />
      ) : (
        <Text variant="headline" color={textColor}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    borderRadius: 25,
    borderCurve: 'continuous',
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faded: { opacity: 0.5 },
});
