import { ActivityIndicator } from 'react-native';
import type { ActivityIndicatorProps } from 'react-native';

import { useTheme } from './theme';

export function Spinner(props: ActivityIndicatorProps) {
  const theme = useTheme();
  return <ActivityIndicator color={theme.textSecondary} {...props} />;
}
