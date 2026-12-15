import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { budgetCategoryFilters } from './categoryFilter';
import type { BudgetCategoryFilter } from './categoryFilter';

type BudgetCategoryFilterBarProps = {
  value: BudgetCategoryFilter;
  /** How many categories the selected filter shows. */
  count: number;
  onChange: (value: BudgetCategoryFilter) => void;
};

export function BudgetCategoryFilterBar({
  value,
  count,
  onChange,
}: BudgetCategoryFilterBarProps) {
  const { t } = useTranslation();

  const labels: Record<BudgetCategoryFilter, string> = {
    all: t('All'),
    underbudgeted: t('Underbudgeted'),
    overbudgeted: t('Overbudgeted'),
    available: t('Available'),
  };

  return (
    <View
      data-testid="budget-category-filter"
      style={{
        flexDirection: 'row',
        alignSelf: 'flex-start',
        flexShrink: 0,
        padding: 3,
        marginLeft: 5,
        marginBottom: 8,
        gap: 2,
        borderRadius: 8,
        border: '1px solid ' + theme.buttonNormalBorder,
        backgroundColor: theme.buttonNormalBackground,
        boxShadow: styles.cardShadow,
      }}
    >
      {budgetCategoryFilters.map((filter, idx) => {
        const isSelected = filter === value;
        const previous = budgetCategoryFilters[idx - 1];
        // A divider between two unselected options, as in a segmented control
        const showDivider =
          previous != null && !isSelected && previous !== value;

        return (
          <Fragment key={filter}>
            {showDivider && (
              <View
                aria-hidden
                style={{
                  width: 1,
                  marginTop: 5,
                  marginBottom: 5,
                  backgroundColor: theme.tableBorder,
                }}
              />
            )}
            <Button
              variant="bare"
              aria-pressed={isSelected}
              onPress={() => onChange(filter)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                padding: '4px 12px',
                borderRadius: 6,
                color: theme.buttonNormalText,
                ...(isSelected && {
                  backgroundColor: theme.buttonPrimaryBackground,
                  color: theme.buttonPrimaryText,
                }),
              }}
            >
              {labels[filter]}
              {isSelected && filter !== 'all' && (
                <View
                  aria-label={t('{{count}} categories', { count })}
                  style={{
                    minWidth: 20,
                    padding: '0 6px',
                    borderRadius: 10,
                    fontSize: 12,
                    fontWeight: 600,
                    textAlign: 'center',
                    backgroundColor: theme.buttonNormalBackground,
                    color: theme.buttonNormalText,
                    ...styles.tnum,
                  }}
                >
                  {count}
                </View>
              )}
            </Button>
          </Fragment>
        );
      })}
    </View>
  );
}
