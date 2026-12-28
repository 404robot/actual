import { install } from 'react-native-quick-crypto';

import { numberToParts } from './number-parts';

// Sets `Buffer` and `crypto`, which React Native does not have
install();

const numberFormat: Partial<Intl.NumberFormat> = Intl.NumberFormat.prototype;
numberFormat.formatToParts ??= function formatToParts(
  this: Intl.NumberFormat,
  value,
) {
  return numberToParts(this, Number(value));
};
