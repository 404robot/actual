/** What a list of transactions shows comes from all of these. */
export const TRANSACTION_TABLES = [
  'transactions',
  'accounts',
  'categories',
  'category_mapping',
  'payees',
  'payee_mapping',
];

export const CATEGORY_TABLES = [
  'categories',
  'category_groups',
  'category_mapping',
  'preferences',
];

export const SCHEDULE_TABLES = [
  'schedules',
  'schedules_next_date',
  'rules',
  ...TRANSACTION_TABLES,
];
