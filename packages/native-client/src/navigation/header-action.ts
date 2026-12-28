import type { SymbolName } from '#ui/Symbol';

export type HeaderAction = {
  label: string;
  symbol: SymbolName;
  onPress: () => void;
  /** The one action the screen is about, such as saving. */
  isPrimary?: boolean;
  isDisabled?: boolean;
};

export type HeaderActions = {
  left?: HeaderAction[];
  right?: HeaderAction[];
};
