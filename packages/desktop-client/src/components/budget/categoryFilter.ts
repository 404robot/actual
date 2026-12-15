import type { LocalPrefs } from '@actual-app/core/types/prefs';

import { getGoalDifference } from './util';

export type BudgetCategoryFilter = NonNullable<
  LocalPrefs['budget.categoryFilter']
>;

export const budgetCategoryFilters = [
  'all',
  'underbudgeted',
  'overbudgeted',
  'available',
] as const satisfies readonly BudgetCategoryFilter[];

/** The spreadsheet values of one category for one month. */
export type CategoryBudgetValues = {
  budgeted: number | null;
  balance: number | null;
  goal: number | null;
  longGoal: number | null;
};

/**
 * Whether a category belongs under the given filter.
 *
 * - underbudgeted: it has a goal and is funded below it
 * - overbudgeted: it has a goal and is funded above it
 * - available: its balance is positive
 *
 * Funding is compared as the goal indicator does: against the balance for a
 * long-term goal, against the budgeted amount otherwise, rounded as displayed.
 */
export function matchesCategoryFilter(
  filter: BudgetCategoryFilter,
  values: CategoryBudgetValues | undefined,
  decimalPlaces = 2,
): boolean {
  if (filter === 'all') {
    return true;
  }
  if (!values) {
    return false;
  }

  const balance = values.balance ?? 0;

  if (filter === 'available') {
    return balance > 0;
  }

  if (values.goal == null) {
    return false;
  }

  const have = values.longGoal === 1 ? balance : (values.budgeted ?? 0);
  const diff = getGoalDifference(have, values.goal, decimalPlaces);

  return filter === 'underbudgeted' ? diff < 0 : diff > 0;
}
