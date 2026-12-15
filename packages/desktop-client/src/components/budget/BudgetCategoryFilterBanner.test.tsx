import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TestProviders } from '#mocks';

import { BudgetCategoryFilterBanner } from './BudgetCategoryFilterBanner';

describe('BudgetCategoryFilterBanner', () => {
  it('renders nothing when every category is shown', () => {
    render(
      <BudgetCategoryFilterBanner
        filter="all"
        count={12}
        isLoading={false}
        onClear={vi.fn()}
      />,
      { wrapper: TestProviders },
    );

    expect(
      screen.queryByTestId('budget-category-filter-banner'),
    ).not.toBeInTheDocument();
  });

  it('names the filter and how many categories it shows', () => {
    render(
      <BudgetCategoryFilterBanner
        filter="overspent"
        count={3}
        isLoading={false}
        onClear={vi.fn()}
      />,
      { wrapper: TestProviders },
    );

    expect(
      screen.getByTestId('budget-category-filter-banner'),
    ).toHaveTextContent('Filtered: Overspent (3)');
  });

  it('leaves the count out until the balances have loaded', () => {
    render(
      <BudgetCategoryFilterBanner
        filter="available"
        count={12}
        isLoading
        onClear={vi.fn()}
      />,
      { wrapper: TestProviders },
    );

    expect(
      screen.getByTestId('budget-category-filter-banner'),
    ).toHaveTextContent(/^Filtered: AvailableClear$/);
  });

  it('clears the filter', async () => {
    const onClear = vi.fn();
    render(
      <BudgetCategoryFilterBanner
        filter="available"
        count={5}
        isLoading={false}
        onClear={onClear}
      />,
      { wrapper: TestProviders },
    );

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

    expect(onClear).toHaveBeenCalledOnce();
  });
});
