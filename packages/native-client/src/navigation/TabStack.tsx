import type { ReactNode } from 'react';

import { Stack } from 'expo-router';

import { useStackOptions } from './useStackOptions';

/** The stack of one tab; its first screen gets a large title on iOS. */
export function TabStack({ children }: { children: ReactNode }) {
  const options = useStackOptions();
  return <Stack screenOptions={options}>{children}</Stack>;
}
