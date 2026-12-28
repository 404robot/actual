import { send } from '@actual-app/core/native';

export type EditablePayee = {
  id: string;
  name: string;
  isFavorite: boolean;
};

/** Without the ones that stand for a transfer: those follow their account. */
export async function loadPayees(): Promise<EditablePayee[]> {
  const payees = await send('payees-get');
  return payees
    .filter(payee => !payee.transfer_acct)
    .map(payee => ({
      id: payee.id,
      name: payee.name,
      isFavorite: Boolean(payee.favorite),
    }));
}

export async function savePayee({ id, name, isFavorite }: EditablePayee) {
  await send('payees-batch-change', {
    updated: [{ id, name, favorite: isFavorite }],
  });
}

export async function deletePayees(ids: string[]) {
  await send('payees-batch-change', { deleted: ids.map(id => ({ id })) });
}

/** Everything of the first payee goes to the second one. */
export async function mergePayee(id: string, targetId: string) {
  await send('payees-merge', { mergeIds: [id], targetId });
}

/** Payees no transaction, schedule or rule uses. */
export async function loadUnusedPayees(): Promise<string[]> {
  const [unused, payees] = await Promise.all([
    send('payees-get-orphaned'),
    loadPayees(),
  ]);
  const known = new Set(payees.map(({ id }) => id));
  return unused.map(({ id }) => id).filter(id => known.has(id));
}
