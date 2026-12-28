import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import type { SymbolName } from './Icon';
import { Text } from './Text';
import { useTheme } from './theme';

type RowProps = {
  title: string;
  subtitle?: string | null;
  symbol?: SymbolName;
  /** At the end of the row: text, or for example an amount or a switch. */
  value?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Shows that the row leads to another screen. */
  hasChevron?: boolean;
  isSelected?: boolean;
  isDestructive?: boolean;
  /** For rows that do something instead of leading somewhere. */
  isAction?: boolean;
  isDimmed?: boolean;
  accessibilityLabel?: string;
};

export function Row({
  title,
  subtitle,
  symbol,
  value,
  onPress,
  onLongPress,
  hasChevron = false,
  isSelected,
  isDestructive = false,
  isAction = false,
  isDimmed = false,
  accessibilityLabel,
}: RowProps) {
  const theme = useTheme();
  const content = (
    <>
      {symbol && (
        <Icon
          name={symbol}
          color={isDimmed ? theme.textTertiary : theme.accent}
        />
      )}
      <View style={styles.texts}>
        <Text
          numberOfLines={2}
          color={
            isDestructive
              ? 'negative'
              : isAction
                ? 'accent'
                : isDimmed
                  ? 'textSecondary'
                  : 'text'
          }
        >
          {title}
        </Text>
        {subtitle ? (
          <Text variant="subheadline" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {typeof value === 'string' ? (
        <Text color="textSecondary" numberOfLines={1} style={styles.value}>
          {value}
        </Text>
      ) : (
        value
      )}
      {isSelected && <Icon name="confirm" size={18} color={theme.accent} />}
      {hasChevron && <Icon name="next" size={14} color={theme.textTertiary} />}
    </>
  );

  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={
        isSelected === undefined ? undefined : { selected: isSelected }
      }
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: theme.fill },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  texts: { flex: 1, gap: 1 },
  value: { flexShrink: 1, maxWidth: '60%', textAlign: 'right' },
});
