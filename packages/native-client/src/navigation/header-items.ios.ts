import type { NativeStackNavigationOptions } from 'expo-router/native-stack';

import { symbols } from '#ui/Symbol';

import type { HeaderAction, HeaderActions } from './header-action';

// Real bar button items: on iOS 26 and later the system puts them on glass
function toItem(action: HeaderAction) {
  return {
    type: 'button',
    label: action.label,
    accessibilityLabel: action.label,
    icon: { type: 'sfSymbol', name: symbols[action.symbol].ios },
    variant: action.isPrimary ? 'prominent' : 'plain',
    disabled: action.isDisabled,
    onPress: action.onPress,
  } as const;
}

export function headerItems({
  left,
  right,
}: HeaderActions): NativeStackNavigationOptions {
  return {
    unstable_headerLeftItems: left && (() => left.map(toItem)),
    unstable_headerRightItems: right && (() => right.map(toItem)),
  };
}
