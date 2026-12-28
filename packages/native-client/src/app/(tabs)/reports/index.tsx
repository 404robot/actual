import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import type { ColorValue } from 'react-native';

import { monthUtils } from '@actual-app/core/native';

import { loadCashFlow, loadNetWorth, loadSpending } from '#data/reports';
import type {
  CategorySpending,
  MonthlyCashFlow,
  MonthlyNetWorth,
} from '#data/reports';
import { TRANSACTION_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { ColumnChart } from '#reports/ColumnChart';
import { usePullToSync } from '#session/usePullToSync';
import { formatMonth } from '#ui/dates';
import { EmptyState } from '#ui/EmptyState';
import { Amount, useMoneyFormat } from '#ui/money';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Segments } from '#ui/Segments';
import { Spinner } from '#ui/Spinner';
import { Text } from '#ui/Text';
import { useTheme } from '#ui/theme';

const RANGES = ['3', '6', '12'] as const;

export default function ReportsScreen() {
  const { t } = useTranslation();
  const pullToSync = usePullToSync();
  const [range, setRange] = useState<(typeof RANGES)[number]>('6');
  const monthCount = Number(range);
  const reports = useEngineData(
    `reports:${range}`,
    async () => {
      const [netWorth, cashFlow, spending] = await Promise.all([
        loadNetWorth(monthCount),
        loadCashFlow(monthCount),
        loadSpending(monthCount),
      ]);
      return { netWorth, cashFlow, spending };
    },
    { tables: TRANSACTION_TABLES },
  );
  const isEmpty =
    reports != null &&
    reports.spending.length === 0 &&
    reports.netWorth.every(({ amount }) => amount === 0) &&
    reports.cashFlow.every(({ income }) => income === 0);

  return (
    <ScreenScrollView {...pullToSync}>
      <View style={styles.range}>
        <Segments
          options={RANGES.map(value => ({
            value,
            label: t('{{amount}} months', { amount: value }),
          }))}
          value={range}
          onChange={setRange}
        />
      </View>
      {reports == null && <Spinner />}
      {isEmpty && (
        <EmptyState
          symbol="reports"
          title={t('Nothing to show yet')}
          message={t('Reports appear once there are transactions.')}
        />
      )}
      {reports && !isEmpty && (
        <>
          <NetWorth data={reports.netWorth} />
          <CashFlow data={reports.cashFlow} />
          <Spending data={reports.spending} />
        </>
      )}
    </ScreenScrollView>
  );
}

// A month that is chosen may not be there any more in a shorter range
function useSelectedMonth(data: Array<{ month: string }>) {
  const [chosen, setChosen] = useState(monthUtils.currentMonth());
  const isShown = data.some(({ month }) => month === chosen);
  const selected = isShown ? chosen : data[data.length - 1].month;
  return [selected, setChosen] as const;
}

function NetWorth({ data }: { data: MonthlyNetWorth[] }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const format = useMoneyFormat();
  const [selected, setSelected] = useSelectedMonth(data);
  const find = (wanted: string) =>
    data.find(({ month }) => month === wanted)?.amount ?? 0;
  return (
    <Section title={t('Net worth')}>
      <View style={styles.figure}>
        <Text variant="subheadline" color="textSecondary">
          {selected === monthUtils.currentMonth()
            ? t('Now')
            : t('End of {{month}}', { month: formatMonth(selected) })}
        </Text>
        <Amount
          variant="title"
          value={find(selected)}
          tone="negative"
          adjustsFontSizeToFit
        />
      </View>
      <ColumnChart
        months={data.map(({ month }) => month)}
        series={[
          { color: theme.chartFirst, values: data.map(({ amount }) => amount) },
        ]}
        selectedMonth={selected}
        onSelect={setSelected}
        describe={month => `${formatMonth(month)}, ${format(find(month))}`}
      />
    </Section>
  );
}

function CashFlow({ data }: { data: MonthlyCashFlow[] }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const format = useMoneyFormat();
  const [selected, setSelected] = useSelectedMonth(data);
  const find = (wanted: string) => {
    const { income = 0, spent = 0 } =
      data.find(({ month }) => month === wanted) ?? {};
    return { income, spent };
  };
  const { income, spent } = find(selected);
  return (
    <Section title={t('Income and spending')}>
      <View style={styles.legend}>
        <Text variant="subheadline" color="textSecondary">
          {formatMonth(selected)}
        </Text>
        <LegendRow
          color={theme.chartSecond}
          label={t('Income')}
          value={income}
        />
        <LegendRow color={theme.chartFirst} label={t('Spent')} value={spent} />
        <LegendRow label={t('Left over')} value={income - spent} />
      </View>
      <ColumnChart
        months={data.map(({ month }) => month)}
        series={[
          { color: theme.chartSecond, values: data.map(row => row.income) },
          { color: theme.chartFirst, values: data.map(row => row.spent) },
        ]}
        selectedMonth={selected}
        onSelect={setSelected}
        describe={month =>
          t('{{month}}, income {{income}}, spent {{spent}}', {
            month: formatMonth(month),
            income: format(find(month).income),
            spent: format(find(month).spent),
          })
        }
      />
    </Section>
  );
}

type LegendRowProps = { color?: ColorValue; label: string; value: number };

function LegendRow({ color, label, value }: LegendRowProps) {
  return (
    <View style={styles.legendRow} accessible>
      <View
        style={[styles.swatch, color != null && { backgroundColor: color }]}
      />
      <Text style={styles.legendLabel}>{label}</Text>
      <Amount value={value} tone="negative" />
    </View>
  );
}

const SHORT_LIST = 8;

function Spending({ data }: { data: CategorySpending[] }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [isShowingAll, setIsShowingAll] = useState(false);
  if (data.length === 0) {
    return null;
  }
  const most = data[0].spent;
  const total = data.reduce((sum, { spent }) => sum + spent, 0);
  return (
    <Section
      title={t('Spending by category')}
      detail={<Amount variant="footnote" color="textSecondary" value={total} />}
    >
      {(isShowingAll ? data : data.slice(0, SHORT_LIST)).map(
        ({ id, name, spent }) => (
          <View key={id ?? 'none'} style={styles.bar} accessible>
            <View style={styles.barTexts}>
              <Text numberOfLines={1} style={styles.legendLabel}>
                {name ?? t('Uncategorized')}
              </Text>
              <Amount value={spent} color="textSecondary" />
            </View>
            <View
              style={{
                width: `${Math.max((spent / most) * 100, 1)}%`,
                height: 8,
                borderTopRightRadius: 4,
                borderBottomRightRadius: 4,
                backgroundColor: theme.chartFirst,
              }}
            />
          </View>
        ),
      )}
      {data.length > SHORT_LIST && (
        <Row
          title={isShowingAll ? t('Show less') : t('Show all')}
          isAction
          onPress={() => setIsShowingAll(!isShowingAll)}
        />
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  range: { marginHorizontal: 16, marginBottom: 20 },
  figure: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6, gap: 2 },
  legend: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6, gap: 6 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendLabel: { flex: 1 },
  swatch: { width: 12, height: 12, borderRadius: 3 },
  bar: { paddingHorizontal: 16, paddingVertical: 12, gap: 6 },
  barTexts: { flexDirection: 'row', gap: 12 },
});
