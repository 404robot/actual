import { useTranslation } from 'react-i18next';

import { Stack } from 'expo-router';

import { TabStack } from '#navigation/TabStack';

export default function AccountsLayout() {
  const { t } = useTranslation();
  return (
    <TabStack>
      <Stack.Screen
        name="index"
        options={{ title: t('Accounts'), headerLargeTitleEnabled: true }}
      />
      <Stack.Screen name="[id]" />
    </TabStack>
  );
}
