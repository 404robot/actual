import { createContext, use } from 'react';
import type { ReactNode } from 'react';

import { send, util } from '@actual-app/core/native';

import { useEngineData } from '#data/useEngineData';

import { Text } from './Text';
import type { TextProps } from './Text';

type FormatMoney = (amount: number) => string;

const MoneyContext = createContext<FormatMoney>(amount =>
  util.integerToCurrency(amount),
);

/** Formats money the way the open budget is set up to. */
export function MoneyFormatProvider({ children }: { children: ReactNode }) {
  const format = useEngineData<FormatMoney>(
    'money-format',
    async () => {
      const prefs = await send('preferences/get');
      util.setNumberFormat(
        util.parseNumberFormat({
          format: prefs.numberFormat,
          hideFraction: prefs.hideFraction,
        }),
      );
      const currency = prefs.defaultCurrencyCode;
      const hasDecimalPlaces =
        prefs['flags.currency'] === 'true' &&
        Boolean(currency) &&
        String(prefs.hideFraction) !== 'true';
      // A new function each time, so that everything on screen is redrawn
      return amount =>
        hasDecimalPlaces
          ? util.integerToCurrencyWithDecimal(amount, currency)
          : util.integerToCurrency(amount);
    },
    { tables: ['preferences'] },
  );

  // Nothing is shown until the format is known: amounts would change under
  // the reader otherwise
  return format && <MoneyContext value={format}>{children}</MoneyContext>;
}

export function useMoneyFormat(): FormatMoney {
  return use(MoneyContext);
}

type AmountProps = Omit<TextProps, 'children'> & {
  value: number;
  /** Colors the amount by its sign. */
  tone?: 'none' | 'negative' | 'both';
  /** Income gets a plus sign, so color is not the only difference. */
  hasPlusSign?: boolean;
};

export function Amount({
  value,
  tone = 'none',
  hasPlusSign = false,
  color,
  style,
  ...props
}: AmountProps) {
  const format = useMoneyFormat();
  const toneColor =
    value < 0 && tone !== 'none'
      ? 'negative'
      : value > 0 && tone === 'both'
        ? 'positive'
        : color;
  return (
    <Text
      numberOfLines={1}
      {...props}
      color={toneColor}
      style={[{ fontVariant: ['tabular-nums'] }, style]}
    >
      {hasPlusSign && value > 0 ? '+' : ''}
      {format(value)}
    </Text>
  );
}
