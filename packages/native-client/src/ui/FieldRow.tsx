import type { Ref } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { TextInputInstance, TextInputProps } from 'react-native';

import { Text } from './Text';
import { useTheme } from './theme';

type FieldRowProps = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Leaves the label to screen readers; the placeholder has to explain it. */
  isLabelHidden?: boolean;
  ref?: Ref<TextInputInstance>;
};

export function FieldRow({
  label,
  isLabelHidden = false,
  ...props
}: FieldRowProps) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {!isLabelHidden && <Text>{label}</Text>}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textTertiary}
        selectionColor={theme.accent}
        {...props}
        style={[
          styles.input,
          { color: theme.text },
          !isLabelHidden && styles.alignedToEnd,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  input: { flex: 1, fontSize: 17, paddingVertical: 12 },
  alignedToEnd: { textAlign: 'right' },
});
