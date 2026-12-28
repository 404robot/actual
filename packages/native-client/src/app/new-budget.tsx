import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack, useRouter } from 'expo-router';

import { headerItems } from '#navigation/header-items';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { useCloseSheets } from '#navigation/useCloseSheets';
import { createBudget } from '#session/actions';
import { useSession } from '#session/session';
import { useAction } from '#session/useAction';
import { Button } from '#ui/Button';
import { ErrorMessage } from '#ui/ErrorMessage';
import { FieldRow } from '#ui/FieldRow';
import { focusOnceSettled } from '#ui/focus-once-settled';
import { FormButton } from '#ui/FormButton';
import { Section } from '#ui/Section';

export default function NewBudgetScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const closeSheets = useCloseSheets();
  const { serverUrl, isSignedIn } = useSession();
  const [name, setName] = useState('');
  const { run, running, error } = useAction();

  async function create() {
    const result = await run('create a budget', () =>
      createBudget(name.trim() || t('My budget')),
    );
    if (result) {
      closeSheets();
    }
  }

  return (
    <>
      <Stack.Screen
        options={headerItems({
          left: [
            {
              label: t('Cancel'),
              symbol: 'close',
              onPress: () => router.back(),
            },
          ],
        })}
      />
      <ScreenScrollView>
        <Section
          title={t('Name')}
          footer={
            serverUrl && isSignedIn
              ? t('It will sync with {{server}}.', { server: serverUrl })
              : undefined
          }
        >
          <FieldRow
            label={t('Name')}
            isLabelHidden
            placeholder={t('My budget')}
            value={name}
            onChangeText={setName}
            ref={focusOnceSettled}
            returnKeyType="done"
            onSubmitEditing={() => void create()}
          />
        </Section>
        <ErrorMessage message={error} />
        <FormButton>
          <Button
            label={t('Create budget')}
            isBusy={running != null}
            onPress={() => void create()}
          />
        </FormButton>
      </ScreenScrollView>
    </>
  );
}
