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
    </TabStack>
  );
}
