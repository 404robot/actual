import { useTranslation } from 'react-i18next';

import { Stack } from 'expo-router';

import { TabStack } from '#navigation/TabStack';

export default function SettingsLayout() {
  const { t } = useTranslation();
  return (
    <TabStack>
      <Stack.Screen
        name="index"
        options={{ title: t('Settings'), headerLargeTitleEnabled: true }}
      />
      <Stack.Screen name="categories" options={{ title: t('Categories') }} />
      <Stack.Screen name="payees" options={{ title: t('Payees') }} />
    </TabStack>
  );
}
