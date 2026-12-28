import { StyleSheet, View } from 'react-native';

import DateTimePicker from '@react-native-community/datetimepicker';

import type { DateRowProps } from './date-row-props';
import { toDate, toDay } from './dates';
import { Text } from './Text';

export function DateRow({ label, value, onChange }: DateRowProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <DateTimePicker
        mode="date"
        display="compact"
        value={toDate(value)}
        onValueChange={(_, date) => onChange(toDay(date))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  label: { flex: 1 },
});
