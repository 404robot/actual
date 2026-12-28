import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import type { DateRowProps } from './date-row-props';
import { formatDay, toDate, toDay } from './dates';
import { Row } from './Row';

export function DateRow({ label, value, onChange }: DateRowProps) {
  return (
    <Row
      title={label}
      value={formatDay(value)}
      onPress={() =>
        DateTimePickerAndroid.open({
          mode: 'date',
          value: toDate(value),
          onValueChange: (_, date) => onChange(toDay(date)),
        })
      }
    />
  );
}
