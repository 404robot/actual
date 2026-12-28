import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

type Question = {
  title: string;
  message?: string;
  /** The button that goes ahead. */
  action: string;
  isDestructive?: boolean;
  onConfirm: () => void;
};

/** Asks before something that is hard to take back. */
export function useConfirm() {
  const { t } = useTranslation();
  return ({ title, message, action, isDestructive, onConfirm }: Question) =>
    Alert.alert(title, message, [
      { text: t('Cancel'), style: 'cancel' },
      {
        text: action,
        style: isDestructive ? 'destructive' : 'default',
        onPress: onConfirm,
      },
    ]);
}
