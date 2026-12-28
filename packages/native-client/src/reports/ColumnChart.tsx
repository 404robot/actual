import { Pressable, StyleSheet, View } from 'react-native';
import type { ColorValue } from 'react-native';

import { toDate } from '#ui/dates';
import { Text } from '#ui/Text';
import { useTheme } from '#ui/theme';

type Series = { color: ColorValue; values: number[] };

type ColumnChartProps = {
  months: string[];
  /** One value for each month. */
  series: Series[];
  selectedMonth: string;
  onSelect: (month: string) => void;
  /** What a screen reader says for a month. */
  describe: (month: string) => string;
};

const HEIGHT = 160;
const RADIUS = 4;

/** Columns on a common baseline. Tapping a month shows its numbers. */
export function ColumnChart({
  months,
  series,
  selectedMonth,
  onSelect,
  describe,
}: ColumnChartProps) {
  const theme = useTheme();
  const values = series.flatMap(one => one.values);
  const top = Math.max(0, ...values);
  const bottom = Math.min(0, ...values);
  const scale = top === bottom ? 0 : HEIGHT / (top - bottom);
  const baseline = top * scale;

  return (
    <View style={styles.chart}>
      <View
        pointerEvents="none"
        style={[
          styles.baseline,
          { top: PADDING + baseline, backgroundColor: theme.separator },
        ]}
      />
      {months.map((month, index) => {
        const isSelected = month === selectedMonth;
        return (
          <Pressable
            key={month}
            accessibilityRole="button"
            accessibilityLabel={describe(month)}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(month)}
            style={[
              styles.month,
              isSelected && { backgroundColor: theme.fill },
            ]}
          >
            <View style={styles.columns}>
              {series.map(({ color, values: seriesValues }, seriesIndex) => {
                const value = seriesValues[index];
                const height = Math.abs(value) * scale;
                return (
                  <View
                    key={seriesIndex}
                    style={[
                      styles.column,
                      {
                        backgroundColor: color,
                        // Something should show for a small amount
                        height: value === 0 ? 0 : Math.max(height, 2),
                        marginTop: value > 0 ? baseline - height : baseline,
                      },
                      value > 0 ? styles.up : styles.down,
                    ]}
                  />
                );
              })}
            </View>
            <Text
              variant="caption"
              color={isSelected ? 'text' : 'textSecondary'}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={isSelected && styles.selectedLabel}
            >
              {toDate(month).toLocaleDateString(undefined, {
                month: months.length > 6 ? 'narrow' : 'short',
              })}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const PADDING = 6;

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 12 },
  month: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: PADDING,
    borderRadius: 10,
    borderCurve: 'continuous',
  },
  columns: {
    height: HEIGHT,
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 3,
  },
  column: { flex: 1, maxWidth: 24 },
  up: { borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS },
  down: { borderBottomLeftRadius: RADIUS, borderBottomRightRadius: RADIUS },
  baseline: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: StyleSheet.hairlineWidth,
  },
  selectedLabel: { fontWeight: '600' },
});
