import { monthUtils, q, send } from '@actual-app/core/native';

import { query } from './queries';

export type ScheduleStatus =
  | 'completed'
  | 'paid'
  | 'missed'
  | 'due'
  | 'scheduled';

type RecurringDate = {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval?: number;
  patterns?: unknown[];
  start: string;
  endMode?: string;
};

type StoredAmount = number | { num1: number; num2: number };

type StoredSchedule = {
  id: string;
  name: string | null;
  next_date: string;
  completed: boolean;
  posts_transaction: boolean;
  _payee: string | null;
  _account: string | null;
  _amount: StoredAmount | null;
  _amountOp: string | null;
  _date: RecurringDate | string | null;
  _conditions: Array<{ field: string; op: string }> | null;
  payeeName: string | null;
  accountName: string | null;
};

export type ListedSchedule = {
  id: string;
  /** Falls back to the payee. */
  name: string | null;
  accountName: string | null;
  amount: number;
  isApproximate: boolean;
  nextDate: string;
  isRecurring: boolean;
  status: ScheduleStatus;
};

export const REPEATS = [
  'never',
  'daily',
  'weekly',
  'every-2-weeks',
  'monthly',
  'every-3-months',
  'yearly',
] as const;

/** 'custom' is anything that can only be set up in the web or desktop app. */
export type Repeat = (typeof REPEATS)[number] | 'custom';

const INTERVALS = {
  daily: { frequency: 'daily', interval: 1 },
  weekly: { frequency: 'weekly', interval: 1 },
  'every-2-weeks': { frequency: 'weekly', interval: 2 },
  monthly: { frequency: 'monthly', interval: 1 },
  'every-3-months': { frequency: 'monthly', interval: 3 },
  yearly: { frequency: 'yearly', interval: 1 },
} as const;

export type ScheduleDraft = {
  id: string | null;
  name: string;
  payeeId: string | null;
  accountId: string | null;
  isExpense: boolean;
  /** Without a sign. */
  amount: number;
  isApproximate: boolean;
  /** The first day, or the only one. */
  date: string;
  repeat: Repeat;
  postsTransaction: boolean;
};

export type SavedSchedule = ScheduleDraft &
  Pick<ListedSchedule, 'status' | 'nextDate'> & {
    storedDate: StoredSchedule['_date'];
    storedAmount: StoredSchedule['_amount'];
  };

function fetchSchedules(filter: Record<string, unknown>) {
  return query<StoredSchedule>(
    q('schedules')
      .filter(filter)
      .select([
        '*',
        { payeeName: '_payee.name' },
        { accountName: '_account.name' },
      ]),
  );
}

export async function loadSchedules(): Promise<ListedSchedule[]> {
  const schedules = await fetchSchedules({});
  const statuses = await loadStatuses(schedules);
  return schedules
    .map(schedule => ({
      id: schedule.id,
      name: schedule.name || schedule.payeeName,
      accountName: schedule.accountName,
      amount: getAmount(schedule._amount),
      isApproximate: schedule._amountOp !== 'is',
      nextDate: schedule.next_date,
      isRecurring: isRecurring(schedule),
      status: statuses.get(schedule.id)!,
    }))
    .sort((a, b) => a.nextDate.localeCompare(b.nextDate));
}

export async function loadSchedule(id: string): Promise<SavedSchedule | null> {
  const [schedule] = await fetchSchedules({ id });
  if (!schedule) {
    return null;
  }
  const amount = getAmount(schedule._amount);
  const date = schedule._date;
  return {
    id,
    name: schedule.name ?? '',
    payeeId: schedule._payee,
    accountId: schedule._account,
    isExpense: amount <= 0,
    amount: Math.abs(amount),
    isApproximate: schedule._amountOp !== 'is',
    date: (typeof date === 'string' ? date : date?.start) ?? schedule.next_date,
    repeat: getRepeat(date),
    postsTransaction: schedule.posts_transaction,
    status: (await loadStatuses([schedule])).get(id)!,
    nextDate: schedule.next_date,
    storedDate: date,
    storedAmount: schedule._amount,
  };
}

export function createScheduleDraft(): ScheduleDraft {
  return {
    id: null,
    name: '',
    payeeId: null,
    accountId: null,
    isExpense: true,
    amount: 0,
    isApproximate: false,
    date: monthUtils.currentDay(),
    repeat: 'monthly',
    postsTransaction: false,
  };
}

export async function saveSchedule(
  draft: ScheduleDraft,
  saved: SavedSchedule | null,
) {
  const conditions = [
    { op: 'is' as const, field: 'payee' as const, value: draft.payeeId! },
    { op: 'is' as const, field: 'account' as const, value: draft.accountId! },
    {
      op: 'isapprox' as const,
      field: 'date' as const,
      value: toStoredDate(draft, saved) as string,
    },
    ...getAmountCondition(draft, saved),
    // Without a payee it still needs the condition, to replace the old one
  ].filter(({ field, value }) => value != null || field === 'payee');
  const fields = {
    name: draft.name,
    posts_transaction: draft.postsTransaction,
  };

  if (saved?.id) {
    await send('schedule/update', {
      schedule: { ...fields, id: saved.id },
      conditions,
    });
  } else {
    await send('schedule/create', { schedule: fields, conditions });
  }
}

function getAmountCondition(draft: ScheduleDraft, saved: SavedSchedule | null) {
  const isUnchanged =
    saved != null &&
    saved.amount === draft.amount &&
    saved.isExpense === draft.isExpense &&
    saved.isApproximate === draft.isApproximate;
  // Leaves a range as it is, which the form only shows the middle of
  return isUnchanged
    ? []
    : [
        {
          op: draft.isApproximate ? ('isapprox' as const) : ('is' as const),
          field: 'amount' as const,
          value: draft.isExpense ? 0 - draft.amount : draft.amount,
        },
      ];
}

function toStoredDate(
  { date, repeat }: ScheduleDraft,
  saved: SavedSchedule | null,
): RecurringDate | string {
  if (repeat === 'never') {
    return date;
  }
  const stored = saved?.storedDate;
  // Keeps an end date or anything else the form does not show
  if (repeat === 'custom' || repeat === saved?.repeat) {
    return { ...(stored as RecurringDate), start: date };
  }
  return { ...INTERVALS[repeat], patterns: [], start: date };
}

function getRepeat(date: StoredSchedule['_date']): Repeat {
  if (date == null || typeof date === 'string') {
    return 'never';
  }
  const { frequency, interval = 1, patterns = [], endMode = 'never' } = date;
  const isSimple = patterns.length === 0 && endMode === 'never';
  return (
    (isSimple &&
      REPEATS.find(
        repeat =>
          repeat !== 'never' &&
          INTERVALS[repeat].frequency === frequency &&
          INTERVALS[repeat].interval === interval,
      )) ||
    'custom'
  );
}

export async function deleteSchedule(id: string) {
  await send('schedule/delete', { id });
}

/** Adds the transaction and moves on to the next time. */
export async function postSchedule(id: string, isToday: boolean) {
  await send('schedule/post-transaction', { id, today: isToday });
  await send('schedule/force-run-service');
}

export async function skipSchedule(id: string) {
  await send('schedule/skip-next-date', { id });
}

export async function setScheduleCompleted(id: string, isCompleted: boolean) {
  await send('schedule/update', {
    schedule: { id, completed: isCompleted },
    resetNextDate: !isCompleted,
  });
}

function isRecurring({ _date }: StoredSchedule) {
  return _date != null && typeof _date !== 'string';
}

function getAmount(amount: StoredAmount | null): number {
  return amount == null
    ? 0
    : typeof amount === 'number'
      ? amount
      : Math.round((amount.num1 + amount.num2) / 2);
}

/** The same rules as `getStatus` and what goes with it in the engine. */
async function loadStatuses(schedules: StoredSchedule[]) {
  const today = monthUtils.currentDay();
  const open = schedules.filter(({ completed }) => !completed);
  const posted =
    open.length === 0
      ? []
      : await query<{ schedule: string }>(
          q('transactions')
            .options({ splits: 'all' })
            .filter({
              $or: open.map(schedule => ({
                $and: {
                  schedule: schedule.id,
                  date: { $gte: getEarliestPayment(schedule) },
                },
              })),
            })
            .select(['schedule']),
        );
  const paid = new Set(posted.map(({ schedule }) => schedule));
  return new Map(
    schedules.map(({ id, completed, next_date }): [string, ScheduleStatus] => [
      id,
      completed
        ? 'completed'
        : paid.has(id)
          ? 'paid'
          : next_date < today
            ? 'missed'
            : next_date === today
              ? 'due'
              : 'scheduled',
    ]),
  );
}

/** People may pay up to two days early, but not before the previous time. */
function getEarliestPayment(schedule: StoredSchedule) {
  const { next_date, posts_transaction, _date, _conditions } = schedule;
  const isExactDay =
    posts_transaction ||
    _conditions?.some(({ field, op }) => field === 'date' && op === 'is');
  const daysBetween =
    _date != null && typeof _date !== 'string' && _date.frequency === 'daily'
      ? (_date.interval ?? 1)
      : 7;
  return isExactDay
    ? next_date
    : monthUtils.subDays(next_date, Math.min(2, daysBetween - 1));
}
