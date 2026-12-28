import type { ComponentType } from 'react';

import SegmentedControl from '@react-native-segmented-control/segmented-control';
import type { SegmentedControlProps } from '@react-native-segmented-control/segmented-control';

import { useTheme } from './theme';

// Its types were written for an older version of React Native
const NativeSegments =
  SegmentedControl as unknown as ComponentType<SegmentedControlProps>;

type SegmentsProps<T extends string> = {
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
};

export function Segments<T extends string>({
  options,
  value,
  onChange,
}: SegmentsProps<T>) {
  const theme = useTheme();
  return (
    <NativeSegments
      values={options.map(option => option.label)}
      selectedIndex={options.findIndex(option => option.value === value)}
      appearance={theme.isDark ? 'dark' : 'light'}
      onChange={event =>
        onChange(options[event.nativeEvent.selectedSegmentIndex].value)
      }
      style={{ height: 36 }}
    />
  );
}
