import type { TFunction } from 'i18next';

import type { Repeat, ScheduleStatus } from '#data/schedules';

export function getRepeatLabel(t: TFunction, repeat: Repeat): string {
  return {
    never: t('Never'),
    daily: t('Every day'),
    weekly: t('Every week'),
    'every-2-weeks': t('Every 2 weeks'),
    monthly: t('Every month'),
    'every-3-months': t('Every 3 months'),
    yearly: t('Every year'),
    custom: t('Custom'),
  }[repeat];
}

export function getStatusLabel(
  t: TFunction,
  status: ScheduleStatus,
): string | null {
  return {
    completed: t('Completed'),
    paid: t('Paid'),
    missed: t('Overdue'),
    due: t('Due today'),
    scheduled: null,
  }[status];
}
