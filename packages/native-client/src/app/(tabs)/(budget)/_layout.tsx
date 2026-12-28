import { useTranslation } from 'react-i18next';

import { Stack } from 'expo-router';

import { TabStack } from '#navigation/TabStack';

export default function BudgetLayout() {
  const { t } = useTranslation();
  return (
    <TabStack>
      <Stack.Screen
        name="index"
        options={{ title: t('Budget'), headerLargeTitleEnabled: true }}
      />
      <Stack.Screen name="category-transactions" />
    </TabStack>
  );
}
