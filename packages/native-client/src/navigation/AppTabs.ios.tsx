import { useTranslation } from 'react-i18next';

import { NativeTabs } from 'expo-router/native-tabs';

import { symbols } from '#ui/Symbol';
import { useTheme } from '#ui/theme';

import { getTabs } from './tabs';

/**
 * The system tab bar. It floats on Liquid Glass from iOS 26 on, and gets out
 * of the way while scrolling down. Setting a background here would replace
 * the glass.
 */
export function AppTabs() {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <NativeTabs tintColor={theme.accent} minimizeBehavior="onScrollDown">
      {getTabs(t).map(({ route, symbol, label }) => (
        <NativeTabs.Trigger key={route} name={route}>
          <NativeTabs.Trigger.Icon sf={symbols[symbol].ios} />
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
