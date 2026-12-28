import type { TFunction } from 'i18next';

import type { SymbolName } from '#ui/Symbol';

type Tab = { route: string; symbol: SymbolName; label: string };

export function getTabs(t: TFunction): Tab[] {
  return [
    { route: '(budget)', symbol: 'budget', label: t('Budget') },
    { route: 'accounts', symbol: 'accounts', label: t('Accounts') },
    { route: 'transactions', symbol: 'transactions', label: t('Transactions') },
    { route: 'settings', symbol: 'settings', label: t('Settings') },
  ];
}
