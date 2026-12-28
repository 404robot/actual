import type { Ref } from 'react';
import { TextInput } from 'react-native';
import type { TextInputInstance, TextInputProps } from 'react-native';

import { util } from '@actual-app/core/native';

import { useMoneyFormat } from './money';
import { useTheme } from './theme';

// Beyond this, amounts can't be stored exactly
const MAX_DIGITS = 13;

type AmountInputProps = Omit<
  TextInputProps,
  'value' | 'onChange' | 'onChangeText' | 'keyboardType' | 'selection'
> & {
  value: number;
  onChange: (value: number) => void;
  ref?: Ref<TextInputInstance>;
};

/**
 * Money is typed as digits only and the decimals fill up from the right, so
 * the number pad is enough whatever the number format is.
 */
export function AmountInput({
  value,
  onChange,
  style,
  ...props
}: AmountInputProps) {
  const theme = useTheme();
  const format = useMoneyFormat();
  const decimals = format(0).replace(/\D/g, '').length - 1;
  const text = decimals > 2 ? util.integerToCurrency(value) : format(value);

  function handleChange(changed: string) {
    const digits = changed.replace(/\D/g, '').slice(0, MAX_DIGITS);
    const amount = Number(digits) * (decimals === 0 ? 100 : 1);
    onChange(/[-\u2212]/.test(changed) && amount !== 0 ? -amount : amount);
  }

  return (
    <TextInput
      {...props}
      value={text}
      onChangeText={handleChange}
      selection={{ start: text.length, end: text.length }}
      keyboardType="number-pad"
      selectionColor={theme.accent}
      style={[
        { color: theme.text, fontVariant: ['tabular-nums'], fontSize: 17 },
        style,
      ]}
    />
  );
}
