import type { ColorValue } from 'react-native';

export type Theme = {
  isDark: boolean;
  /** Behind plain lists and text. */
  background: ColorValue;
  /** Behind grouped lists, which put their rows on cards. */
  groupedBackground: ColorValue;
  card: ColorValue;
  /** Controls that sit on a card, and pressed rows. */
  fill: ColorValue;
  text: ColorValue;
  textSecondary: ColorValue;
  textTertiary: ColorValue;
  separator: ColorValue;
  /** Tappable text and symbols. */
  accent: ColorValue;
  /** Filled buttons. */
  accentFill: ColorValue;
  onAccentFill: ColorValue;
  positive: ColorValue;
  negative: ColorValue;
  warning: ColorValue;
  /** Marks in charts, checked for contrast and color blindness together. */
  chartFirst: ColorValue;
  chartSecond: ColorValue;
};
