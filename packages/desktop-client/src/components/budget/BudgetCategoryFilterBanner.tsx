import { Trans } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { useCategoryFilterLabels } from './BudgetCategoryFilterButton';
import type { BudgetCategoryFilter } from './categoryFilter';
import { getScrollbarWidth } from './util';

type BudgetCategoryFilterBannerProps = {
  filter: BudgetCategoryFilter;
  count: number;
  isLoading: boolean;
  onClear: () => void;
};

/** Says that some categories are hidden, so the budget never looks incomplete. */
export function BudgetCategoryFilterBanner({
  filter,
  count,
  isLoading,
  onClear,
}: BudgetCategoryFilterBannerProps) {
  const labels = useCategoryFilterLabels();

  if (filter === 'all') {
    return null;
  }

  return (
    <View
      aria-live="polite"
      data-testid="budget-category-filter-banner"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 0,
        gap: 6,
        marginLeft: 5,
        marginRight: 5 + getScrollbarWidth(),
        padding: '4px 10px',
        fontSize: 12,
        color: theme.pageTextSubdued,
        backgroundColor: theme.budgetCurrentMonth,
        borderBottom: '1px solid ' + theme.tableBorder,
        boxShadow: styles.cardShadow,
        clipPath: 'inset(0 -10px)',
      }}
    >
      <View style={{ ...styles.tnum }}>
        {isLoading ? (
          <Trans>Filtered: {{ filter: labels[filter] }}</Trans>
        ) : (
          <Trans>
            Filtered: {{ filter: labels[filter] }} ({{ count }})
          </Trans>
        )}
      </View>
      <Button
        variant="bare"
        onPress={onClear}
        style={{
          padding: '0 4px',
          fontSize: 12,
          color: theme.pageTextLink,
        }}
      >
        <Trans>Clear</Trans>
      </Button>
    </View>
  );
}
