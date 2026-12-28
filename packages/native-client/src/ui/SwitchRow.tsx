import { Switch } from 'react-native';

import { Row } from './Row';
import { useTheme } from './theme';

type SwitchRowProps = {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  isDisabled?: boolean;
};

export function SwitchRow({
  title,
  subtitle,
  value,
  onChange,
  isDisabled,
}: SwitchRowProps) {
  const theme = useTheme();
  return (
    <Row
      title={title}
      subtitle={subtitle}
      value={
        <Switch
          accessibilityLabel={title}
          value={value}
          disabled={isDisabled}
          trackColor={{ true: theme.accentFill }}
          onValueChange={onChange}
        />
      }
    />
  );
}
