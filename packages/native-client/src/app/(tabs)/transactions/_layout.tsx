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
    </TabStack>
  );
}
