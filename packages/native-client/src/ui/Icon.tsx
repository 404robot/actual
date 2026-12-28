import type { ColorValue } from 'react-native';

import { SymbolView } from 'expo-symbols';
import type { SymbolViewProps } from 'expo-symbols';

type SymbolNames = Exclude<SymbolViewProps['name'], string>;

// SF Symbols on iOS, Material Symbols on Android
export const symbols = {
  budget: { ios: 'chart.pie.fill', android: 'pie_chart' },
  accounts: { ios: 'building.columns.fill', android: 'account_balance' },
  transactions: { ios: 'list.bullet', android: 'receipt_long' },
  settings: { ios: 'gearshape.fill', android: 'settings' },
  add: { ios: 'plus', android: 'add' },
  close: { ios: 'xmark', android: 'close' },
  confirm: { ios: 'checkmark', android: 'check' },
  previous: { ios: 'chevron.left', android: 'chevron_left' },
  next: { ios: 'chevron.right', android: 'chevron_right' },
  expand: { ios: 'chevron.down', android: 'keyboard_arrow_down' },
  search: { ios: 'magnifyingglass', android: 'search' },
  cleared: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  uncleared: { ios: 'circle', android: 'circle' },
  synced: { ios: 'checkmark.icloud', android: 'cloud_done' },
  syncing: { ios: 'arrow.triangle.2.circlepath', android: 'sync' },
  offline: { ios: 'icloud.slash', android: 'cloud_off' },
  problem: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
  phone: { ios: 'iphone', android: 'smartphone' },
  cloud: { ios: 'icloud', android: 'cloud' },
  download: { ios: 'icloud.and.arrow.down', android: 'cloud_download' },
  locked: { ios: 'lock.fill', android: 'lock' },
  today: { ios: 'calendar', android: 'today' },
  reports: { ios: 'chart.bar.fill', android: 'bar_chart' },
  schedule: { ios: 'calendar.badge.clock', android: 'event_repeat' },
  categories: { ios: 'folder', android: 'folder' },
  payees: { ios: 'person.2', android: 'group' },
  bank: { ios: 'arrow.down.circle', android: 'download' },
  edit: { ios: 'pencil', android: 'edit' },
  remove: { ios: 'minus.circle.fill', android: 'do_not_disturb_on' },
  favorite: { ios: 'star.fill', android: 'star' },
  empty: { ios: 'tray', android: 'inbox' },
} satisfies Record<string, SymbolNames>;

export type SymbolName = keyof typeof symbols;

type IconProps = {
  name: SymbolName;
  size?: number;
  color: ColorValue;
};

/**
 * Decorative: whatever contains the icon has to carry the label. Don't name a
 * component `Symbol`: React Compiler uses the global of that name.
 */
export function Icon({ name, size = 22, color }: IconProps) {
  return (
    <SymbolView
      name={symbols[name]}
      size={size}
      tintColor={color}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
