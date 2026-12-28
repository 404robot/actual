import { useTranslation } from 'react-i18next';

import { Stack } from 'expo-router';

import { TabStack } from '#navigation/TabStack';

export default function TransactionsLayout() {
  const { t } = useTranslation();
  return (
    <TabStack>
      <Stack.Screen
        name="index"
        options={{ title: t('Transactions'), headerLargeTitleEnabled: true }}
      />
      <Stack.Screen name="schedules" options={{ title: t('Schedules') }} />
    </TabStack>
  );
}
