import { monthUtils, q, send } from '@actual-app/core/native';

import { query } from './queries';

export type ReconcileState = {
  /** What the bank should show. */
  clearedBalance: number;
  /** Not reconciled before; newest first. */
  transactions: Array<{
    id: string;
    date: string;
    amount: number;
    payeeName: string | null;
    isCleared: boolean;
  }>;
};

export async function loadReconcileState(
  accountId: string,
): Promise<ReconcileState> {
  const [{ data: clearedBalance }, rows] = await Promise.all([
    send(
      'query',
      q('transactions')
        .filter({ account: accountId, cleared: true })
        .options({ splits: 'none' })
        .calculate({ $sum: '$amount' })
        .serialize(),
    ),
    query<{
      id: string;
      date: string;
      amount: number;
      payeeName: string | null;
      cleared: boolean;
    }>(
      q('transactions')
        .filter({ account: accountId, reconciled: false })
        .options({ splits: 'none' })
        .select([
          'id',
          'date',
          'amount',
          'cleared',
          { payeeName: 'payee.name' },
        ])
        .orderBy([{ date: 'desc' }, { sort_order: 'desc' }, 'id']),
    ),
  ]);
  return {
    clearedBalance: clearedBalance ?? 0,
    transactions: rows.map(({ cleared, ...row }) => ({
      ...row,
      isCleared: cleared,
    })),
  };
}

export async function setCleared(id: string, isCleared: boolean) {
  const parts = await query<{ id: string }>(
    q('transactions')
      .filter({ parent_id: id })
      .options({ splits: 'all' })
      .select('id'),
  );
  await send('transactions-batch-update', {
    updated: [{ id }, ...parts].map(part => ({
      id: part.id,
      cleared: isCleared,
    })),
  });
}

/** Makes up for a difference nobody can explain. */
export async function addAdjustment(
  accountId: string,
  amount: number,
  notes: string,
) {
  const transaction = await send('rules-run', {
    transaction: {
      id: crypto.randomUUID(),
      account: accountId,
      amount,
      date: monthUtils.currentDay(),
      notes,
      cleared: true,
    },
  });
  await send('transactions-batch-update', { added: [transaction] });
}

/** Locks everything that is cleared. */
export async function finishReconciling(accountId: string) {
  const cleared = await query<{ id: string }>(
    q('transactions')
      .filter({ account: accountId, cleared: true, reconciled: false })
      .options({ splits: 'all' })
      .select('id'),
  );
  if (cleared.length > 0) {
    await send('transactions-batch-update', {
      updated: cleared.map(({ id }) => ({ id, reconciled: true })),
    });
  }
  await send('account-update', {
    id: accountId,
    last_reconciled: String(Date.now()),
  });
}
