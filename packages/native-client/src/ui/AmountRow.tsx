import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { AmountInput } from './AmountInput';
import { Text } from './Text';

type AmountRowProps = ComponentProps<typeof AmountInput> & { label: string };

export function AmountRow({ label, ...props }: AmountRowProps) {
  return (
    <View style={styles.row}>
      <Text>{label}</Text>
      <AmountInput accessibilityLabel={label} {...props} style={styles.input} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  input: { flex: 1, textAlign: 'right', paddingVertical: 12 },
});
