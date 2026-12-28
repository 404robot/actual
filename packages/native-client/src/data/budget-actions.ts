import { send } from '@actual-app/core/native';

/** The money that has no category yet. */
export const TO_BUDGET = 'to-budget';

type Move = { month: string; from: string; to: string; amount: number };

/** Moves budgeted money. `from` and `to` are categories or `TO_BUDGET`. */
export async function moveMoney({ month, from, to, amount }: Move) {
  const { defaultCurrencyCode: currencyCode = '' } =
    await send('preferences/get');
  if (from === TO_BUDGET) {
    await send('budget/cover-overspending', {
      month,
      from,
      to,
      amount,
      currencyCode,
    });
  } else {
    await send('budget/transfer-category', {
      month,
      from,
      to,
      amount,
      currencyCode,
    });
  }
}
