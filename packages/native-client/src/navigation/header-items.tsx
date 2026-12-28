import type { NativeStackNavigationOptions } from 'expo-router/native-stack';

import type { HeaderActions } from './header-action';
import { HeaderButton } from './HeaderButton';

export function headerItems({
  left,
  right,
}: HeaderActions): NativeStackNavigationOptions {
  return {
    headerLeft:
      left &&
      (() =>
        left.map(action => <HeaderButton key={action.label} {...action} />)),
    headerRight:
      right &&
      (() =>
        right.map(action => <HeaderButton key={action.label} {...action} />)),
  };
}
