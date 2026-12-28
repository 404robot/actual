import { useTranslation } from 'react-i18next';

import Constants from 'expo-constants';
import { useRouter } from 'expo-router';

import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { closeBudget, sync, uploadBudget } from '#session/actions';
import { useSession } from '#session/session';
import { useAction } from '#session/useAction';
import { useSyncStatus } from '#session/useSyncStatus';
import { ErrorMessage } from '#ui/ErrorMessage';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Spinner } from '#ui/Spinner';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { budget, serverUrl, isSignedIn, sync: syncState } = useSession();
  const status = useSyncStatus();
  const { run, running, error } = useAction();
  const isSyncing = syncState.type === 'syncing';
  const canUpload = budget?.cloudFileId == null && serverUrl && isSignedIn;

  return (
    <ScreenScrollView>
      <Section title={t('Budget')}>
        <Row
          title={budget?.name ?? ''}
          subtitle={
            budget?.cloudFileId
              ? t('On this phone, syncs with the server')
              : t('Only on this phone')
          }
        />
        <Row
          title={t('Switch budget')}
          isAction
          onPress={() => void closeBudget()}
        />
      </Section>
      <Section>
        <Row
          symbol="categories"
          title={t('Categories')}
          hasChevron
          onPress={() => router.push('/settings/categories')}
        />
        <Row
          symbol="payees"
          title={t('Payees')}
          hasChevron
          onPress={() => router.push('/settings/payees')}
        />
        <Row
          symbol="schedule"
          title={t('Schedules')}
          hasChevron
          onPress={() => router.push('/transactions/schedules')}
        />
      </Section>
      <ErrorMessage message={error} />
      <Section
        title={t('Sync')}
        footer={
          serverUrl
            ? t(
                'Everything is saved on this phone first, so the app works without a connection. Changes sync by themselves.',
              )
            : t('Connect a server to use this budget on other devices as well.')
        }
      >
        <Row
          symbol={status.symbol}
          title={status.title}
          subtitle={
            status.message ??
            (syncState.type === 'synced'
              ? t('Last synced at {{time}}', {
                  time: syncState.at.toLocaleTimeString(undefined, {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                })
              : undefined)
          }
          onPress={status.solve}
          hasChevron={status.solve != null}
        />
        {budget?.cloudFileId && serverUrl && (
          <Row
            title={t('Sync now')}
            isAction
            value={isSyncing ? <Spinner /> : undefined}
            onPress={() => void sync()}
          />
        )}
        {canUpload && (
          <Row
            title={t('Upload to the server')}
            isAction
            value={running === 'upload' ? <Spinner /> : undefined}
            onPress={() => void run('upload', uploadBudget)}
          />
        )}
      </Section>
      <Section title={t('Server')}>
        {serverUrl && (
          <Row
            symbol="cloud"
            title={serverUrl}
            subtitle={isSignedIn ? t('Signed in') : t('Signed out')}
          />
        )}
        {serverUrl && !isSignedIn && (
          <Row
            title={t('Sign in')}
            isAction
            onPress={() => router.push('/sign-in')}
          />
        )}
        <Row
          title={
            serverUrl ? t('Use a different server') : t('Connect to a server')
          }
          isAction
          onPress={() => router.push('/server')}
        />
      </Section>
      <Section title={t('About')}>
        <Row
          title={t('Version')}
          value={Constants.expoConfig?.version ?? '?'}
        />
      </Section>
    </ScreenScrollView>
  );
}
