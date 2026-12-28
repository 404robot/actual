import { monthUtils, q, send } from '@actual-app/core/native';

import { query } from '#data/queries';

/** One part of a transaction that is split over several categories. */
export type DraftSplit = {
  id: string;
  categoryId: string | null;
  /** Negative when it goes the other way, like a refund within a purchase. */
  amount: number;
  notes: string;
  /** Only when it is not the payee of the whole transaction. */
  payeeId: string | null;
};

/** A transaction while it is being entered or changed. */
export type Draft = {
  /** Null until it was saved for the first time. */
  id: string | null;
  accountId: string | null;
  payee: { id: string; name: string } | { newName: string } | null;
  categoryId: string | null;
  isExpense: boolean;
  /** Without a sign. */
  amount: number;
  date: string;
  notes: string;
  isCleared: boolean;
  /** Locked in by a reconciliation. */
  isReconciled: boolean;
  /** Empty for a transaction with a single category. */
  splits: DraftSplit[];
  /** What was saved before, to find the ones that were removed. */
  savedSplitIds: string[];
};

export type DraftAccount = {
  id: string;
  name: string;
  isOffBudget: boolean;
  isClosed: boolean;
};

export type DraftPayee = {
  id: string;
  name: string;
  /** The other account, for payees that stand for a transfer. */
  transferAccountId: string | null;
};

export type DraftCategoryGroup = {
  id: string;
  name: string;
  categories: Array<{ id: string; name: string }>;
};

/** What the fields can be set to. */
export type DraftChoices = {
  accounts: DraftAccount[];
  payees: DraftPayee[];
  categoryGroups: DraftCategoryGroup[];
};

export async function loadDraftChoices(): Promise<DraftChoices> {
  const [accounts, payees, categories] = await Promise.all([
    send('accounts-get'),
    send('payees-get'),
    send('get-categories'),
  ]);
  const accountNames = new Map(accounts.map(({ id, name }) => [id, name]));
  return {
    accounts: accounts.map(account => ({
      id: account.id,
      name: account.name,
      isOffBudget: Boolean(account.offbudget),
      isClosed: Boolean(account.closed),
    })),
    payees: payees.map(payee => ({
      id: payee.id,
      name:
        (payee.transfer_acct && accountNames.get(payee.transfer_acct)) ||
        payee.name,
      transferAccountId: payee.transfer_acct ?? null,
    })),
    categoryGroups: categories.grouped
      .filter(group => !group.hidden)
      .map(group => ({
        id: group.id,
        name: group.name,
        categories: (group.categories ?? [])
          .filter(category => !category.hidden)
          .map(({ id, name }) => ({ id, name })),
      })),
  };
}

export function createDraft(
  { accounts }: DraftChoices,
  start: { accountId?: string; categoryId?: string },
): Draft {
  const open = accounts.filter(account => !account.isClosed);
  const account =
    open.find(({ id }) => id === start.accountId) ??
    open.find(({ isOffBudget }) => !isOffBudget) ??
    open[0];
  return {
    id: null,
    accountId: account?.id ?? null,
    payee: null,
    categoryId: start.categoryId ?? null,
    isExpense: true,
    amount: 0,
    date: monthUtils.currentDay(),
    notes: '',
    isCleared: false,
    isReconciled: false,
    splits: [],
    savedSplitIds: [],
  };
}

type StoredTransaction = {
  id: string;
  account: string;
  payee: string | null;
  category: string | null;
  amount: number;
  date: string;
  notes: string | null;
  cleared: boolean;
  reconciled: boolean;
  is_child: boolean;
  parent_id: string | null;
};

function fetchTransactions(filter: Record<string, unknown>) {
  return query<StoredTransaction>(
    q('transactions')
      .filter(filter)
      .options({ splits: 'all' })
      .select('*')
      .orderBy([{ sort_order: 'desc' }, 'id']),
  );
}

export async function loadDraft(
  id: string,
  choices: DraftChoices,
): Promise<Draft | null> {
  const [transaction] = await fetchTransactions({ id });
  if (!transaction) {
    return null;
  }
  if (transaction.is_child && transaction.parent_id) {
    return loadDraft(transaction.parent_id, choices);
  }
  const parts = await fetchTransactions({ parent_id: id });
  // The web app moves the payee of a split to its parts
  const payeeId = transaction.payee ?? parts[0]?.payee;
  const payee = choices.payees.find(other => other.id === payeeId);
  const isExpense = transaction.amount <= 0;
  return {
    id: transaction.id,
    accountId: transaction.account,
    payee: payee ? { id: payee.id, name: payee.name } : null,
    categoryId: transaction.category,
    isExpense,
    amount: Math.abs(transaction.amount),
    date: transaction.date,
    notes: transaction.notes ?? '',
    isCleared: transaction.cleared,
    isReconciled: transaction.reconciled,
    splits: parts.map(part => ({
      id: part.id,
      categoryId: part.category,
      amount: isExpense ? 0 - part.amount : part.amount,
      notes: part.notes ?? '',
      payeeId: part.payee === payeeId ? null : part.payee,
    })),
    savedSplitIds: parts.map(part => part.id),
  };
}

export function createSplit(split: Partial<DraftSplit> = {}): DraftSplit {
  return {
    id: crypto.randomUUID(),
    categoryId: null,
    amount: 0,
    notes: '',
    payeeId: null,
    ...split,
  };
}

/** What is not in any part yet; has to be nothing before saving. */
export function getUnsplitAmount({ amount, splits }: Draft): number {
  return splits.length === 0
    ? 0
    : amount - splits.reduce((total, split) => total + split.amount, 0);
}

function getTransferAccount(draft: Draft, choices: DraftChoices) {
  const { payee } = draft;
  if (!payee || !('id' in payee)) {
    return null;
  }
  const { transferAccountId } =
    choices.payees.find(({ id }) => id === payee.id) ?? {};
  return (
    choices.accounts.find(account => account.id === transferAccountId) ?? null
  );
}

export function isTransfer(draft: Draft, choices: DraftChoices): boolean {
  return getTransferAccount(draft, choices) != null;
}

/**
 * Only money that leaves or enters the budget has a category: nothing off
 * budget, and no transfers between two accounts on budget.
 */
export function canHaveCategory(draft: Draft, choices: DraftChoices): boolean {
  const account = choices.accounts.find(({ id }) => id === draft.accountId);
  const transferAccount = getTransferAccount(draft, choices);
  return (
    !account?.isOffBudget &&
    (transferAccount == null || transferAccount.isOffBudget)
  );
}

function toFields(draft: Draft, payeeId: string | null, accountId: string) {
  return {
    account: accountId,
    date: draft.date,
    amount: draft.isExpense ? -draft.amount : draft.amount,
    payee: payeeId,
    notes: draft.notes.trim(),
    cleared: draft.isCleared,
  };
}

/** Lets the rules of the budget fill in what is still empty. */
export async function applyRules(draft: Draft): Promise<Draft> {
  const payeeId = draft.payee && 'id' in draft.payee ? draft.payee.id : null;
  if (!draft.accountId || !payeeId) {
    return draft;
  }
  const result = await send('rules-run', {
    transaction: {
      id: draft.id ?? 'temp',
      ...toFields(draft, payeeId, draft.accountId),
      category: draft.categoryId ?? undefined,
    },
  });
  return {
    ...draft,
    categoryId: draft.categoryId ?? result.category ?? null,
    notes: draft.notes || (result.notes ?? ''),
  };
}

export async function saveDraft(draft: Draft, choices: DraftChoices) {
  const { accountId, payee } = draft;
  if (!accountId || getUnsplitAmount(draft) !== 0) {
    throw new Error('The transaction is not complete');
  }
  const payeeId = !payee
    ? null
    : 'id' in payee
      ? payee.id
      : await send('payee-create', { name: payee.newName });
  const id = draft.id ?? crypto.randomUUID();
  const fields = toFields(draft, payeeId, accountId);
  const isSplit = draft.splits.length > 0;
  const hasCategory = !isSplit && canHaveCategory(draft, choices);
  const transaction = {
    id,
    ...fields,
    category: toCategory(hasCategory ? draft.categoryId : null),
    ...((isSplit || draft.savedSplitIds.length > 0) && {
      is_parent: isSplit,
      error: null,
    }),
  };
  const parts = draft.splits.map((split, index) => ({
    id: split.id,
    ...fields,
    amount: draft.isExpense ? 0 - split.amount : split.amount,
    payee: split.payeeId ?? payeeId,
    category: toCategory(split.categoryId),
    notes: split.notes.trim(),
    reconciled: draft.isReconciled,
    is_child: true,
    parent_id: id,
    // Keeps the order they were entered in
    sort_order: -(index + 1),
  }));
  const keptIds = new Set(draft.splits.map(split => split.id));
  const isNewPart = (part: { id: string }) =>
    !draft.savedSplitIds.includes(part.id);

  const { 'learn-categories': learnCategories = 'true' } =
    await send('preferences/get');
  await send('transactions-batch-update', {
    added: [...(draft.id ? [] : [transaction]), ...parts.filter(isNewPart)],
    updated: [
      ...(draft.id ? [transaction] : []),
      ...parts.filter(part => !isNewPart(part)),
    ],
    deleted: draft.savedSplitIds
      .filter(savedId => !keptIds.has(savedId))
      .map(savedId => ({ id: savedId })),
    learnCategories: String(learnCategories) === 'true',
  });
}

// The engine tells "no category" from "leave it as it is" by null, which its
// types don't know about
function toCategory(id: string | null) {
  return id as string | undefined;
}

export async function deleteTransaction(id: string) {
  await send('transactions-batch-update', { deleted: [{ id }] });
}
