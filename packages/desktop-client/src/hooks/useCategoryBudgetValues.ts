import { useEffect, useState } from 'react';

import * as monthUtils from '@actual-app/core/shared/months';
import type { CategoryEntity } from '@actual-app/core/types/models';

import type { CategoryBudgetValues } from '#components/budget/categoryFilter';
import { envelopeBudget, trackingBudget } from '#spreadsheet/bindings';

import { useSpreadsheet } from './useSpreadsheet';

type UseCategoryBudgetValuesProps = {
  type: 'envelope' | 'tracking';
  month: string;
  categoryIds: Array<CategoryEntity['id']>;
  /** Skip binding the cells, e.g. while no filter needs them. */
  enabled?: boolean;
};

const fields = ['budgeted', 'balance', 'goal', 'longGoal'] as const;
const emptyValues: ReadonlyMap<CategoryEntity['id'], CategoryBudgetValues> =
  new Map();

/**
 * Live budgeted, balance and goal values of the given categories for one
 * month, keyed by category id. A category is missing until its cells load.
 */
export function useCategoryBudgetValues({
  type,
  month,
  categoryIds,
  enabled = true,
}: UseCategoryBudgetValuesProps): ReadonlyMap<
  CategoryEntity['id'],
  CategoryBudgetValues
> {
  const spreadsheet = useSpreadsheet();

  // A stable key, so a new array with the same ids does not rebind every cell
  const categoryIdsKey = categoryIds.join(',');
  // What the stored values were read for; values for another key are stale
  const valuesKey = `${type}|${month}|${categoryIdsKey}`;
  const [state, setState] = useState<{
    key: string;
    values: Map<CategoryEntity['id'], CategoryBudgetValues>;
  }>({ key: '', values: new Map() });

  useEffect(() => {
    if (!enabled || categoryIdsKey === '') {
      return;
    }

    const budget = type === 'tracking' ? trackingBudget : envelopeBudget;
    const sheetName = monthUtils.sheetForMonth(month);
    const bindingFor = {
      budgeted: budget.catBudgeted,
      balance: budget.catBalance,
      goal: budget.catGoal,
      longGoal: budget.catLongGoal,
    };

    const unbinds = categoryIdsKey.split(',').flatMap(categoryId =>
      fields.map(field =>
        spreadsheet.bind(sheetName, bindingFor[field](categoryId), result => {
          const value = typeof result.value === 'number' ? result.value : null;
          setState(prev => {
            const prevValues = prev.key === valuesKey ? prev.values : new Map();
            const current = prevValues.get(categoryId);
            if (current && current[field] === value) {
              return prev;
            }
            const next = new Map(prevValues);
            next.set(categoryId, {
              budgeted: null,
              balance: null,
              goal: null,
              longGoal: null,
              ...current,
              [field]: value,
            });
            return { key: valuesKey, values: next };
          });
        }),
      ),
    );

    return () => unbinds.forEach(unbind => unbind());
  }, [categoryIdsKey, enabled, month, spreadsheet, type, valuesKey]);

  return enabled && state.key === valuesKey ? state.values : emptyValues;
}
