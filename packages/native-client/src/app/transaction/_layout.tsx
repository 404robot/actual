import { useTranslation } from 'react-i18next';

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { useStackOptions } from '#navigation/useStackOptions';
import { DraftProvider } from '#transactions/DraftContext';

export default function TransactionLayout() {
  const { t } = useTranslation();
  const router = useRouter();
  const options = useStackOptions();
  const params = useLocalSearchParams<{
    transactionId?: string;
    accountId?: string;
    categoryId?: string;
  }>();
  return (
    <DraftProvider {...params} onMissing={() => router.back()}>
      <Stack screenOptions={options}>
        <Stack.Screen
          name="index"
          options={{
            title: params.transactionId
              ? t('Transaction')
              : t('New transaction'),
          }}
        />
        <Stack.Screen name="payee" options={{ title: t('Payee') }} />
        <Stack.Screen name="category" options={{ title: t('Category') }} />
        <Stack.Screen name="account" options={{ title: t('Account') }} />
      </Stack>
    </DraftProvider>
  );
}
