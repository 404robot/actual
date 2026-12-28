import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { monthUtils, q, send, startEngine } from '@actual-app/core/native';

import { moveMoney, TO_BUDGET } from '#data/budget-actions';
import {
  deleteCategory,
  deleteGroup,
  isCategoryUsed,
  loadCategoryGroups,
  saveCategory,
  saveGroup,
} from '#data/categories';
import {
  deletePayees,
  loadPayees,
  loadUnusedPayees,
  mergePayee,
  savePayee,
} from '#data/payees';
import {
  loadAccounts,
  loadBudgetMonth,
  loadTransactions,
  query,
} from '#data/queries';
import {
  addAdjustment,
  finishReconciling,
  loadReconcileState,
  setCleared,
} from '#data/reconcile';
import { loadCashFlow, loadNetWorth, loadSpending } from '#data/reports';
import {
  createScheduleDraft,
  deleteSchedule,
  loadSchedule,
  loadSchedules,
  postSchedule,
  saveSchedule,
  setScheduleCompleted,
  skipSchedule,
} from '#data/schedules';
import {
  createDraft,
  createSplit,
  getUnsplitAmount,
  loadDraft,
  loadDraftChoices,
  saveDraft,
} from '#transactions/draft';
import type { Draft } from '#transactions/draft';

import { createNodeHost } from './node-host';

const today = monthUtils.currentDay();
const month = monthUtils.currentMonth();

let root: string;
let checking: string;

async function add(changes: Partial<Draft>) {
  const choices = await loadDraftChoices();
  await saveDraft(
    { ...createDraft(choices, { accountId: checking }), ...changes },
    choices,
  );
  const [{ id }] = await loadTransactions(
    { accountId: changes.accountId ?? checking },
    1,
  );
  return id;
}

async function findCategory(name: string) {
  const groups = await loadCategoryGroups();
  return groups.flatMap(group => group.categories).find(c => c.name === name);
}

async function getFigures(name: string) {
  const { groups } = await loadBudgetMonth(month);
  return groups.flatMap(group => group.categories).find(c => c.name === name)!;
}

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'actual-native-'));
  await startEngine(createNodeHost(root).host);
  await send('create-budget', { budgetName: 'Test' });
  checking = await send('account-create', { name: 'Checking' });
});

afterEach(async () => {
  await send('close-budget');
  rmSync(root, { recursive: true, force: true });
});

describe('categories', () => {
  it('adds, renames, moves and hides categories and groups', async () => {
    await saveGroup(null, { name: 'Fun', isHidden: false });
    const fun = (await loadCategoryGroups()).find(g => g.name === 'Fun')!;
    await saveCategory(
      null,
      { name: 'Games', groupId: fun.id, isHidden: false },
      false,
    );
    const food = (await findCategory('Food'))!;
    await saveCategory(
      food,
      { name: 'Groceries', groupId: fun.id, isHidden: true },
      false,
    );
    await saveGroup(fun, { name: 'Play', isHidden: true });

    const play = (await loadCategoryGroups()).find(g => g.id === fun.id)!;
    expect(play).toMatchObject({ name: 'Play', isHidden: true });
    expect(play.categories).toHaveLength(2);
    expect(play.categories.find(c => c.id === food.id)).toMatchObject({
      name: 'Groceries',
      isHidden: true,
    });
  });

  it('keeps the transactions of a deleted category', async () => {
    const food = (await findCategory('Food'))!;
    const general = (await findCategory('General'))!;
    expect(await isCategoryUsed(food.id)).toBe(false);
    await add({ amount: 1000, categoryId: food.id });
    expect(await isCategoryUsed(food.id)).toBe(true);

    await deleteCategory(food.id, general.id);
    expect(await findCategory('Food')).toBeUndefined();
    expect((await getFigures('General')).activity).toBe(-1000);
  });

  it('deletes a group', async () => {
    await saveGroup(null, { name: 'Fun', isHidden: false });
    const fun = (await loadCategoryGroups()).find(g => g.name === 'Fun')!;
    await deleteGroup(fun.id);
    expect((await loadCategoryGroups()).some(g => g.id === fun.id)).toBe(false);
  });
});

describe('payees', () => {
  it('renames, merges and deletes', async () => {
    await add({ payee: { newName: 'Shop' }, amount: 100 });
    await add({ payee: { newName: 'Shop 24' }, amount: 200 });
    const unused = await send('payee-create', { name: 'Unused' });
    const payees = await loadPayees();
    const shop = payees.find(({ name }) => name === 'Shop')!;
    const shop24 = payees.find(({ name }) => name === 'Shop 24')!;

    await savePayee({ ...shop, name: 'Corner shop', isFavorite: true });
    await mergePayee(shop24.id, shop.id);
    const transactions = await loadTransactions({ accountId: checking }, 10);
    expect(transactions.map(({ payeeName }) => payeeName)).toEqual([
      'Corner shop',
      'Corner shop',
    ]);

    expect(await loadUnusedPayees()).toContain(unused);
    await deletePayees(await loadUnusedPayees());
    expect(await loadPayees()).toEqual([
      { id: shop.id, name: 'Corner shop', isFavorite: true },
    ]);
    await deletePayees([shop.id]);
    const [transaction] = await loadTransactions({ accountId: checking }, 1);
    expect(transaction.payeeName).toBeNull();
  });
});

describe('split transactions', () => {
  it('saves, changes and undoes a split', async () => {
    const food = (await findCategory('Food'))!.id;
    const general = (await findCategory('General'))!.id;
    const id = await add({
      payee: { newName: 'Market' },
      amount: 3000,
      splits: [
        createSplit({ categoryId: food, amount: 2000 }),
        createSplit({ categoryId: general, amount: 1000, notes: 'soap' }),
      ],
    });
    expect(await loadTransactions({ accountId: checking }, 10)).toMatchObject([
      { amount: -3000, splitCount: 2, payeeName: 'Market' },
    ]);
    expect((await getFigures('Food')).activity).toBe(-2000);
    expect((await getFigures('General')).activity).toBe(-1000);

    const choices = await loadDraftChoices();
    const draft = (await loadDraft(id, choices))!;
    expect(draft.splits.map(({ amount, notes }) => [amount, notes])).toEqual([
      [2000, ''],
      [1000, 'soap'],
    ]);
    const changed = {
      ...draft,
      splits: [
        { ...draft.splits[1], amount: 2500 },
        createSplit({ categoryId: food, amount: 500 }),
      ],
    };
    await saveDraft(changed, choices);
    expect((await getFigures('Food')).activity).toBe(-500);
    expect((await getFigures('General')).activity).toBe(-2500);
    const reloaded = (await loadDraft(id, choices))!;
    expect(reloaded.splits.map(({ amount }) => amount)).toEqual([2500, 500]);
    // Opening one part shows the whole transaction
    expect((await loadDraft(reloaded.splits[0].id, choices))?.id).toBe(id);

    await saveDraft({ ...reloaded, splits: [], categoryId: food }, choices);
    expect((await getFigures('Food')).activity).toBe(-3000);
    expect((await getFigures('General')).activity).toBe(0);
    expect(await loadTransactions({ accountId: checking }, 10)).toMatchObject([
      { amount: -3000, splitCount: 0, categoryName: 'Food' },
    ]);
  });

  it('refuses parts that do not add up', async () => {
    const splits = [createSplit({ amount: 400 }), createSplit()];
    await expect(add({ amount: 1000, splits })).rejects.toThrow();
    const choices = await loadDraftChoices();
    const draft = { ...createDraft(choices, {}), amount: 1000, splits };
    expect(getUnsplitAmount(draft)).toBe(600);
  });

  it('shows the payee of a split made in the web app', async () => {
    const id = await add({
      payee: { newName: 'Market' },
      amount: 300,
      splits: [createSplit({ amount: 100 }), createSplit({ amount: 200 })],
    });
    await send('transactions-batch-update', {
      updated: [{ id, payee: null as unknown as string }],
    });
    const [transaction] = await loadTransactions({ accountId: checking }, 1);
    expect(transaction.payeeName).toBe('Market');
    const draft = await loadDraft(id, await loadDraftChoices());
    expect(draft?.payee).toMatchObject({ name: 'Market' });
    expect(draft?.splits[0].payeeId).toBeNull();
  });
});

describe('reconciling', () => {
  it('locks what is cleared, parts of splits too', async () => {
    const id = await add({
      amount: 3000,
      splits: [createSplit({ amount: 1000 }), createSplit({ amount: 2000 })],
    });
    await add({ amount: 500 });
    expect((await loadReconcileState(checking)).clearedBalance).toBe(0);

    await setCleared(id, true);
    const state = await loadReconcileState(checking);
    expect(state.clearedBalance).toBe(-3000);
    expect(state.transactions).toHaveLength(2);
    await addAdjustment(checking, 100, 'Adjustment');
    expect((await loadReconcileState(checking)).clearedBalance).toBe(-2900);

    await finishReconciling(checking);
    expect((await loadReconcileState(checking)).transactions).toMatchObject([
      { amount: -500, isCleared: false },
    ]);
    const locked = await query(
      q('transactions')
        .filter({ reconciled: true })
        .options({ splits: 'all' })
        .select('id'),
    );
    expect(locked).toHaveLength(4);
  });
});

describe('accounts', () => {
  it('moves the balance of a closed account', async () => {
    const savings = await send('account-create', { name: 'Savings' });
    await add({ amount: 700, isExpense: false });
    await send('account-close', { id: checking, transferAccountId: savings });
    expect(await loadAccounts()).toMatchObject([
      { name: 'Checking', isClosed: true, balance: 0 },
      { name: 'Savings', isClosed: false, balance: 700, bankLink: null },
    ]);
    await send('account-reopen', { id: checking });
    expect((await loadAccounts())[0].isClosed).toBe(false);
  });
});

describe('schedules', () => {
  async function addSchedule(
    changes: Partial<ReturnType<typeof createScheduleDraft>>,
  ) {
    const payeeId = await send('payee-create', { name: 'Landlord' });
    await saveSchedule(
      {
        ...createScheduleDraft(),
        payeeId,
        accountId: checking,
        amount: 90000,
        ...changes,
      },
      null,
    );
    return (await loadSchedules())[0].id;
  }

  it('posts what is due and moves on to the next time', async () => {
    const id = await addSchedule({ name: 'Rent' });
    expect(await loadSchedules()).toMatchObject([
      {
        name: 'Rent',
        accountName: 'Checking',
        amount: -90000,
        isApproximate: false,
        nextDate: today,
        isRecurring: true,
        status: 'due',
      },
    ]);

    await postSchedule(id, false);
    expect(await loadTransactions({ accountId: checking }, 10)).toMatchObject([
      { amount: -90000, payeeName: 'Landlord', date: today },
    ]);
    expect((await loadSchedule(id))?.status).toBe('paid');

    await skipSchedule(id);
    const next = (await loadSchedule(id))!;
    expect(next.status).toBe('scheduled');
    expect(next.nextDate > today).toBe(true);
  });

  it('changes a schedule without touching the rest of it', async () => {
    const start = monthUtils.addDays(today, 3);
    const id = await addSchedule({ date: start, repeat: 'weekly' });
    const rule = {
      start,
      frequency: 'monthly' as const,
      patterns: [{ type: 'day' as const, value: 5 }],
    };
    await send('schedule/update', {
      schedule: { id },
      conditions: [
        { op: 'isapprox', field: 'date', value: rule },
        { op: 'isbetween', field: 'amount', value: { num1: -300, num2: -100 } },
      ],
    });
    const saved = (await loadSchedule(id))!;
    expect(saved).toMatchObject({ repeat: 'custom', amount: 200 });

    await saveSchedule({ ...saved, name: 'Gym' }, saved);
    const kept = (await loadSchedule(id))!;
    expect(kept.name).toBe('Gym');
    expect(kept.storedDate).toMatchObject(rule);
    expect(kept.storedAmount).toEqual({ num1: -300, num2: -100 });

    await saveSchedule(
      { ...kept, repeat: 'never', amount: 250, isExpense: false },
      kept,
    );
    expect(await loadSchedules()).toMatchObject([
      { name: 'Gym', isRecurring: false, amount: 250, nextDate: start },
    ]);
  });

  it('can do without a payee', async () => {
    const id = await addSchedule({ name: 'Cash' });
    const saved = (await loadSchedule(id))!;
    await saveSchedule({ ...saved, payeeId: null }, saved);
    expect((await loadSchedule(id))?.payeeId).toBeNull();
    await postSchedule(id, false);
    expect(await loadTransactions({ accountId: checking }, 5)).toMatchObject([
      { payeeName: null, amount: -90000 },
    ]);
  });

  it('completes, restarts and deletes', async () => {
    const id = await addSchedule({ repeat: 'never' });
    await setScheduleCompleted(id, true);
    expect((await loadSchedule(id))?.status).toBe('completed');
    await setScheduleCompleted(id, false);
    expect((await loadSchedule(id))?.status).toBe('due');
    await deleteSchedule(id);
    expect(await loadSchedules()).toEqual([]);
  });

  it('knows what was missed', async () => {
    await addSchedule({
      repeat: 'never',
      date: monthUtils.subDays(today, 10),
    });
    expect((await loadSchedules())[0].status).toBe('missed');
  });
});

describe('moving money', () => {
  it('covers overspending and moves what is left', async () => {
    const food = (await findCategory('Food'))!.id;
    const general = (await findCategory('General'))!.id;
    const [income] = (await loadCategoryGroups())
      .filter(group => group.isIncome)
      .flatMap(group => group.categories);
    await add({ amount: 10000, isExpense: false, categoryId: income.id });
    await add({ amount: 3000, categoryId: food });

    await moveMoney({ month, from: TO_BUDGET, to: food, amount: 3000 });
    expect((await getFigures('Food')).balance).toBe(0);
    expect((await loadBudgetMonth(month)).toBudget).toBe(7000);
    await moveMoney({ month, from: TO_BUDGET, to: general, amount: 5000 });
    await moveMoney({ month, from: general, to: food, amount: 1000 });
    await moveMoney({ month, from: general, to: TO_BUDGET, amount: 1500 });
    expect((await getFigures('Food')).balance).toBe(1000);
    expect((await getFigures('General')).balance).toBe(2500);
    expect((await loadBudgetMonth(month)).toBudget).toBe(3500);

    await send('budget/hold-for-next-month', { month, amount: 500 });
    expect(await loadBudgetMonth(month)).toMatchObject({
      held: 500,
      toBudget: 3000,
    });
  });
});

describe('reports', () => {
  it('adds up months, without counting transfers', async () => {
    const savings = await send('account-create', { name: 'Savings' });
    const house = await send('account-create', {
      name: 'House',
      offBudget: true,
    });
    const food = (await findCategory('Food'))!.id;
    const general = (await findCategory('General'))!.id;
    const lastMonth = monthUtils.subMonths(month, 1);
    await add({ amount: 9000, isExpense: false, date: `${lastMonth}-10` });
    await add({ amount: 400, categoryId: food, date: `${month}-01` });
    await add({
      amount: 1000,
      date: `${month}-01`,
      splits: [
        createSplit({ categoryId: food, amount: 200 }),
        createSplit({ categoryId: general, amount: 800 }),
      ],
    });
    await add({ amount: 50, date: `${month}-01` });
    await add({ accountId: house, amount: 100000, isExpense: false });
    const { payees } = await loadDraftChoices();
    const { id, name } = payees.find(p => p.transferAccountId === savings)!;
    await add({ amount: 5000, payee: { id, name }, date: `${month}-01` });

    expect(await loadNetWorth(3)).toEqual([
      { month: monthUtils.subMonths(month, 2), amount: 0 },
      { month: lastMonth, amount: 9000 },
      { month, amount: 107550 },
    ]);
    expect(await loadCashFlow(2)).toEqual([
      { month: lastMonth, income: 9000, spent: 0 },
      { month, income: 0, spent: 1450 },
    ]);
    expect(await loadSpending(1)).toEqual([
      { id: general, name: 'General', spent: 800 },
      { id: food, name: 'Food', spent: 600 },
      { id: null, name: null, spent: 50 },
    ]);
  });
});
