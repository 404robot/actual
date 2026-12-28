import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useRouter } from 'expo-router';

import { downloadBudget, uploadBudget } from './actions';
import { describeError } from './describe-error';
import { useSession } from './session';
import { describeSync } from './sync-status';

/** The state of syncing in words, and what a tap does about a problem. */
export function useSyncStatus() {
  const { t } = useTranslation();
  const router = useRouter();
  const { budget, sync } = useSession();
  const status = describeSync(t, sync);

  async function showIfFailed(action: Promise<{ error?: string }>) {
    const { error } = await action;
    if (error) {
      Alert.alert(t('That did not work'), describeError(t, error));
    }
  }

  function solve() {
    const { cloudFileId, id } = budget ?? {};
    switch (status.solution) {
      case 'sign-in':
        router.push('/sign-in');
        break;
      case 'unlock':
        router.push({
          pathname: '/unlock',
          params: { cloudFileId: cloudFileId ?? '' },
        });
        break;
      case 'download-again':
        Alert.alert(
          t('Download again?'),
          t('Changes on this phone that have not synced yet will be lost.'),
          [
            { text: t('Cancel'), style: 'cancel' },
            {
              text: t('Download'),
              style: 'destructive',
              onPress: () =>
                cloudFileId &&
                void showIfFailed(downloadBudget(cloudFileId, id)),
            },
          ],
        );
        break;
      case 'upload':
        void showIfFailed(uploadBudget());
        break;
      default:
        break;
    }
  }

  return { ...status, solve: status.solution ? solve : undefined };
}
