import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';

import { useFocusEffect, useRouter } from 'expo-router';

import { ScreenScrollView } from '#navigation/ScreenScrollView';
import {
  createBudget,
  createDemoBudget,
  downloadBudget,
  openBudget,
  signOut,
} from '#session/actions';
import { loadBudgetFiles } from '#session/budget-files';
import type { BudgetFile, BudgetFiles } from '#session/budget-files';
import { useSession } from '#session/session';
import { useAction } from '#session/useAction';
import { EmptyState } from '#ui/EmptyState';
import { ErrorMessage } from '#ui/ErrorMessage';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';

export default function BudgetsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { serverUrl, isSignedIn } = useSession();
  const [budgets, setBudgets] = useState<BudgetFiles | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { run, running, error } = useAction();

  async function refresh() {
    setIsRefreshing(true);
    setBudgets(await loadBudgetFiles());
    setIsRefreshing(false);
  }

  useFocusEffect(
    // Stable on purpose: a new function would load the list again
    useCallback(() => {
      let isActive = true;
      void loadBudgetFiles().then(files => {
        if (isActive) {
          setBudgets(files);
        }
      });
      return () => {
        isActive = false;
      };
    }, []),
  );

  function open(file: BudgetFile) {
    if (file.localId) {
      const { localId } = file;
      void run(localId, () => openBudget(localId));
    } else if (file.cloudFileId && file.isLocked) {
      router.push({
        pathname: '/unlock',
        params: { cloudFileId: file.cloudFileId, name: file.name },
      });
    } else if (file.cloudFileId) {
      const { cloudFileId } = file;
      void run(cloudFileId, () => downloadBudget(cloudFileId));
    }
  }

  function describe(file: BudgetFile) {
    if (!file.localId) {
      return file.isLocked ? t('On the server, encrypted') : t('On the server');
    }
    return file.cloudFileId
      ? t('On this phone, syncs with the server')
      : t('Only on this phone');
  }

  return (
    <ScreenScrollView
      onRefresh={() => void refresh()}
      isRefreshing={isRefreshing}
    >
      <ErrorMessage message={error} />
      {serverUrl && !isSignedIn && (
        <Section>
          <Row
            symbol="problem"
            title={t('Signed out')}
            subtitle={t('Sign in to see the budgets on {{server}}', {
              server: serverUrl,
            })}
            hasChevron
            onPress={() => router.push('/sign-in')}
          />
        </Section>
      )}
      {budgets == null && <ActivityIndicator style={{ marginBottom: 28 }} />}
      {budgets?.files.length === 0 && (
        <EmptyState
          symbol="empty"
          title={t('No budgets yet')}
          message={t('Create your first one below.')}
        />
      )}
      {budgets != null && budgets.files.length > 0 && (
        <Section
          footer={
            serverUrl && isSignedIn && !budgets.hasServerFiles
              ? t(
                  "The server can't be reached. Budgets on this phone still work.",
                )
              : undefined
          }
        >
          {budgets.files.map(file => {
            const key = file.localId ?? file.cloudFileId ?? file.name;
            return (
              <Row
                key={key}
                symbol={
                  file.localId ? 'phone' : file.isLocked ? 'locked' : 'download'
                }
                title={file.name}
                subtitle={describe(file)}
                value={running === key ? <ActivityIndicator /> : undefined}
                hasChevron={running !== key}
                onPress={() => open(file)}
              />
            );
          })}
        </Section>
      )}
      <Section>
        <Row
          symbol="add"
          title={t('Create a new budget')}
          isAction
          value={running === 'create' ? <ActivityIndicator /> : undefined}
          onPress={() => void run('create', () => createBudget(t('My budget')))}
        />
        <Row
          symbol="budget"
          title={t('View demo')}
          isAction
          value={running === 'demo' ? <ActivityIndicator /> : undefined}
          onPress={() =>
            void run('demo', async () => {
              await createDemoBudget();
              return {};
            })
          }
        />
      </Section>
      <Section>
        {serverUrl ? (
          <Row
            symbol="cloud"
            title={t('Use a different server')}
            subtitle={serverUrl}
            isAction
            onPress={() => router.push('/server')}
          />
        ) : (
          <Row
            symbol="cloud"
            title={t('Connect to a server')}
            isAction
            onPress={() => router.push('/server')}
          />
        )}
        {serverUrl && (
          <Row
            title={t('Sign out')}
            isDestructive
            onPress={() =>
              void run('sign out', async () => {
                await signOut();
                return {};
              })
            }
          />
        )}
      </Section>
    </ScreenScrollView>
  );
}
