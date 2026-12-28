import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { monthUtils, send, startEngine } from '@actual-app/core/native';

import { loadAccounts, loadBudgetMonth, loadTransactions } from '#data/queries';
import {
  applyRules,
  canHaveCategory,
  createDraft,
  deleteTransaction,
  loadDraft,
  loadDraftChoices,
  saveDraft,
} from '#transactions/draft';
import type { Draft } from '#transactions/draft';

import { createNodeHost } from './node-host';

let root: string;
let checking: string;
let savings: string;
let house: string;
let food: string;

async function add(changes: Partial<Draft>) {
  const choices = await loadDraftChoices();
  await saveDraft(
    { ...createDraft(choices, { accountId: checking }), ...changes },
    choices,
  );
}

async function getTransferPayee(accountId: string) {
  const { payees } = await loadDraftChoices();
  const { id, name } = payees.find(
    payee => payee.transferAccountId === accountId,
  )!;
  return { id, name };
}

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), 'actual-native-'));
  await startEngine(createNodeHost(root).host);
  await send('create-budget', { budgetName: 'Test' });
  checking = await send('account-create', { name: 'Checking' });
  savings = await send('account-create', { name: 'Savings' });
  house = await send('account-create', { name: 'House', offBudget: true });
  const { categoryGroups } = await loadDraftChoices();
  food = categoryGroups.flatMap(group => group.categories)[0].id;
});

afterAll(async () => {
  await send('close-budget');
  rmSync(root, { recursive: true, force: true });
});

describe('transactions', () => {
  it('saves an expense with a new payee', async () => {
    await add({
      payee: { newName: 'Bäckerei' },
      amount: 1250,
      categoryId: food,
      notes: ' bread ',
    });

    const [transaction] = await loadTransactions({ accountId: checking }, 10);
    expect(transaction).toMatchObject({
      payeeName: 'Bäckerei',
      amount: -1250,
      notes: 'bread',
      isTransfer: false,
    });
    const accounts = await loadAccounts();
    expect(accounts.find(({ id }) => id === checking)?.balance).toBe(-1250);
    const { groups } = await loadBudgetMonth(monthUtils.currentMonth());
    const category = groups
      .flatMap(group => group.categories)
      .find(({ id }) => id === food);
    expect(category?.activity).toBe(-1250);
  });

  it('finds transactions by payee without regard to accents', async () => {
    expect(await loadTransactions({ search: 'backerei' }, 10)).toHaveLength(1);
    expect(await loadTransactions({ search: 'butcher' }, 10)).toHaveLength(0);
  });

  it('fills in the category a rule knows for the payee', async () => {
    const payee = await send('payee-create', { name: 'Grocer' });
    await send('rule-add', {
      stage: null,
      conditionsOp: 'and',
      conditions: [{ op: 'is', field: 'payee', value: payee, type: 'id' }],
      actions: [{ op: 'set', field: 'category', value: food, type: 'id' }],
    });
    const draft = createDraft(await loadDraftChoices(), {});
    const withPayee = { ...draft, payee: { id: payee, name: 'Grocer' } };

    expect((await applyRules(withPayee)).categoryId).toBe(food);
    expect(
      (await applyRules({ ...withPayee, categoryId: 'other' })).categoryId,
    ).toBe('other');
  });

  it('changes and deletes a transaction', async () => {
    const [{ id }] = await loadTransactions({ search: 'backerei' }, 1);
    const choices = await loadDraftChoices();
    const draft = await loadDraft(id, choices);
    expect(draft).toMatchObject({ isExpense: true, amount: 1250 });

    await saveDraft({ ...draft!, amount: 900, isExpense: false }, choices);
    expect((await loadDraft(id, choices))?.isExpense).toBe(false);
    const [changed] = await loadTransactions({ accountId: checking }, 10);
    expect(changed.amount).toBe(900);

    await deleteTransaction(id);
    expect(await loadTransactions({ accountId: checking }, 10)).toEqual([]);
    expect(await loadDraft(id, choices)).toBeNull();
  });

  it('books a transfer in both accounts and without a category', async () => {
    await add({
      payee: await getTransferPayee(savings),
      amount: 5000,
      categoryId: food,
    });

    const [from] = await loadTransactions({ accountId: checking }, 10);
    const [to] = await loadTransactions({ accountId: savings }, 10);
    expect(from).toMatchObject({
      amount: -5000,
      isTransfer: true,
      categoryName: null,
    });
    expect(to).toMatchObject({ amount: 5000, isTransfer: true });
  });

  it('only allows a category when money leaves the budget', async () => {
    const choices = await loadDraftChoices();
    const draft = createDraft(choices, { accountId: checking });
    const toSavings = { ...draft, payee: await getTransferPayee(savings) };
    const toHouse = { ...draft, payee: await getTransferPayee(house) };

    expect(canHaveCategory(draft, choices)).toBe(true);
    expect(canHaveCategory(toSavings, choices)).toBe(false);
    expect(canHaveCategory(toHouse, choices)).toBe(true);
    expect(canHaveCategory({ ...draft, accountId: house }, choices)).toBe(
      false,
    );
  });
});
