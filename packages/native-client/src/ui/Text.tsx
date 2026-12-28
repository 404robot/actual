import { Text as NativeText } from 'react-native';
import type { TextProps as NativeTextProps } from 'react-native';

import { useTheme } from './theme';
import type { Theme } from './theme-type';

// The text styles of the Human Interface Guidelines at their default size;
// `dynamicTypeRamp` makes them grow with the text size chosen in Settings
const variants = {
  largeTitle: {
    style: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
    ramp: 'largeTitle',
  },
  title: {
    style: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
    ramp: 'title1',
  },
  title3: {
    style: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
    ramp: 'title3',
  },
  headline: {
    style: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
    ramp: 'headline',
  },
  body: { style: { fontSize: 17, lineHeight: 22 }, ramp: 'body' },
  subheadline: {
    style: { fontSize: 15, lineHeight: 20 },
    ramp: 'subheadline',
  },
  footnote: { style: { fontSize: 13, lineHeight: 18 }, ramp: 'footnote' },
  caption: { style: { fontSize: 12, lineHeight: 16 }, ramp: 'caption1' },
} as const;

export type TextProps = NativeTextProps & {
  variant?: keyof typeof variants;
  color?: Exclude<keyof Theme, 'isDark'>;
};

export function Text({
  variant = 'body',
  color = 'text',
  style,
  ...props
}: TextProps) {
  const theme = useTheme();
  const { style: textStyle, ramp } = variants[variant];
  return (
    <NativeText
      dynamicTypeRamp={ramp}
      maxFontSizeMultiplier={2}
      {...props}
      style={[textStyle, { color: theme[color] }, style]}
    />
  );
}
