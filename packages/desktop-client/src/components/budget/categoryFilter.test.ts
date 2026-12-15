import { describe, expect, it } from 'vitest';

import { matchesCategoryFilter } from './categoryFilter';
import type { CategoryBudgetValues } from './categoryFilter';

function values(
  overrides: Partial<CategoryBudgetValues> = {},
): CategoryBudgetValues {
  return {
    budgeted: 0,
    balance: 0,
    goal: null,
    longGoal: null,
    ...overrides,
  };
}

describe('matchesCategoryFilter', () => {
  it('matches everything under "all", even without values', () => {
    expect(matchesCategoryFilter('all', undefined)).toBe(true);
    expect(matchesCategoryFilter('all', values({ balance: -500 }))).toBe(true);
  });

  it('matches nothing but "all" while values are not loaded', () => {
    expect(matchesCategoryFilter('available', undefined)).toBe(false);
    expect(matchesCategoryFilter('underbudgeted', undefined)).toBe(false);
    expect(matchesCategoryFilter('overbudgeted', undefined)).toBe(false);
  });

  describe('available', () => {
    it('matches a positive balance', () => {
      expect(matchesCategoryFilter('available', values({ balance: 1 }))).toBe(
        true,
      );
    });

    it('does not match a zero or negative balance', () => {
      expect(matchesCategoryFilter('available', values({ balance: 0 }))).toBe(
        false,
      );
      expect(
        matchesCategoryFilter('available', values({ balance: -100 })),
      ).toBe(false);
      expect(
        matchesCategoryFilter('available', values({ balance: null })),
      ).toBe(false);
    });
  });

  describe('goal-based filters', () => {
    it('ignores categories without a goal', () => {
      const noGoal = values({ budgeted: 100, balance: 100 });
      expect(matchesCategoryFilter('underbudgeted', noGoal)).toBe(false);
      expect(matchesCategoryFilter('overbudgeted', noGoal)).toBe(false);
    });

    it('compares the budgeted amount with a monthly goal', () => {
      const under = values({ budgeted: 4000, balance: 9000, goal: 5000 });
      const over = values({ budgeted: 6000, balance: 0, goal: 5000 });
      const met = values({ budgeted: 5000, goal: 5000 });

      expect(matchesCategoryFilter('underbudgeted', under)).toBe(true);
      expect(matchesCategoryFilter('overbudgeted', under)).toBe(false);
      expect(matchesCategoryFilter('overbudgeted', over)).toBe(true);
      expect(matchesCategoryFilter('underbudgeted', over)).toBe(false);
      expect(matchesCategoryFilter('underbudgeted', met)).toBe(false);
      expect(matchesCategoryFilter('overbudgeted', met)).toBe(false);
    });

    it('compares the balance with a long-term goal', () => {
      const under = values({
        budgeted: 9000,
        balance: 4000,
        goal: 5000,
        longGoal: 1,
      });
      const over = values({
        budgeted: 0,
        balance: 6000,
        goal: 5000,
        longGoal: 1,
      });

      expect(matchesCategoryFilter('underbudgeted', under)).toBe(true);
      expect(matchesCategoryFilter('overbudgeted', over)).toBe(true);
    });

    it('treats amounts that round to the goal as met', () => {
      // 0 decimal places: 49.99 displays as 50
      const nearlyMet = values({ budgeted: 4999, goal: 5000 });
      expect(matchesCategoryFilter('underbudgeted', nearlyMet, 0)).toBe(false);
      expect(matchesCategoryFilter('underbudgeted', nearlyMet, 2)).toBe(true);
    });
  });
});
