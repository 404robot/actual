import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import * as Haptics from 'expo-haptics';

type RunOptions = {
  onDone?: () => void;
  /** Says what may be wrong, when there is a likely reason. */
  failure?: string;
};

/** Runs a change to the budget and says so when it could not be made. */
export function useTask() {
  const { t } = useTranslation();
  const [isBusy, setIsBusy] = useState(false);

  async function perform(
    action: () => Promise<unknown>,
    { onDone, failure }: RunOptions,
  ) {
    setIsBusy(true);
    try {
      await action();
    } catch (error) {
      console.error('Could not make a change', error);
      setIsBusy(false);
      Alert.alert(
        t('That did not work'),
        failure ?? t('Nothing was changed. Try again.'),
      );
      return;
    }
    setIsBusy(false);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onDone?.();
  }

  return {
    isBusy,
    run: (action: () => Promise<unknown>, options: RunOptions = {}) =>
      void perform(action, options),
  };
}
