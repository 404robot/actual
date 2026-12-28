import { monthUtils } from '@actual-app/core/native';

// 'yyyy-MM' or 'yyyy-MM-dd'. Not `new Date(day)`, which would read the day
// as UTC and end up on the day before in the Americas.
export function toDate(day: string): Date {
  const [year, month, dayOfMonth = 1] = day.split('-').map(Number);
  return new Date(year, month - 1, dayOfMonth);
}

export function toDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const dayOfMonth = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${dayOfMonth}`;
}

export function formatMonth(month: string): string {
  const isThisYear =
    month.slice(0, 4) === monthUtils.currentMonth().slice(0, 4);
  return toDate(month).toLocaleDateString(undefined, {
    month: 'long',
    year: isThisYear ? undefined : 'numeric',
  });
}

export function formatDay(day: string): string {
  const isThisYear = day.slice(0, 4) === monthUtils.currentDay().slice(0, 4);
  return toDate(day).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: isThisYear ? undefined : 'numeric',
  });
}
