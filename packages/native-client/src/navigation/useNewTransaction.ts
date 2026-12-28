import { useTranslation } from 'react-i18next';

import { useRouter } from 'expo-router';

import type { HeaderAction } from './header-action';

/** The header button that starts a new transaction. */
export function useNewTransaction(
  params: { accountId?: string; categoryId?: string } = {},
): HeaderAction {
  const { t } = useTranslation();
  const router = useRouter();
  return {
    label: t('New transaction'),
    symbol: 'add',
    isPrimary: true,
    onPress: () => router.push({ pathname: '/transaction', params }),
  };
}
