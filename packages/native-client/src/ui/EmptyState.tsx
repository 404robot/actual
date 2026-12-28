import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Symbol } from './Symbol';
import type { SymbolName } from './Symbol';
import { Text } from './Text';
import { useTheme } from './theme';

type EmptyStateProps = {
  symbol: SymbolName;
  title: string;
  message?: string;
  children?: ReactNode;
};

export function EmptyState({
  symbol,
  title,
  message,
  children,
}: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      <Symbol name={symbol} size={48} color={theme.textTertiary} />
      <Text variant="title3" style={styles.centered}>
        {title}
      </Text>
      {message != null && (
        <Text
          variant="subheadline"
          color="textSecondary"
          style={styles.centered}
        >
          {message}
        </Text>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 40,
    paddingVertical: 48,
  },
  centered: { textAlign: 'center' },
});
