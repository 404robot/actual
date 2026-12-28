import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Tabs } from 'expo-router/js-tabs';

import { GlassTabBarContext } from './glass-tab-bar-context';
import type { BlurTarget } from './glass-tab-bar-context';
import { GlassTabBar } from './GlassTabBar';
import { getTabs } from './tabs';

export function AppTabs() {
  const { t } = useTranslation();
  const [blurTarget, setBlurTarget] = useState<BlurTarget | null>(null);
  // The same object each time: every screen in the tabs depends on it
  const context = useMemo(() => ({ setBlurTarget }), []);
  const tabs = getTabs(t);
  return (
    <GlassTabBarContext value={context}>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={({ state, emitter, navigateToTab }) => (
          <GlassTabBar
            tabs={tabs}
            blurTarget={blurTarget}
            selectedRoute={state.routes[state.index].name}
            onSelect={route => {
              const { key } = state.routes.find(({ name }) => name === route)!;
              const event = emitter.emit({
                type: 'tabPress',
                target: key,
                canPreventDefault: true,
              });
              if (!event.defaultPrevented) {
                navigateToTab(key);
              }
            }}
          />
        )}
      >
        {tabs.map(({ route, label }) => (
          <Tabs.Screen key={route} name={route} options={{ title: label }} />
        ))}
      </Tabs>
    </GlassTabBarContext>
  );
}
