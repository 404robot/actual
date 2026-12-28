import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { headerItems } from '#navigation/header-items';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { useCloseSheets } from '#navigation/useCloseSheets';
import { downloadBudget, unlockBudget } from '#session/actions';
import { useSession } from '#session/session';
import { useAction } from '#session/useAction';
import { Button } from '#ui/Button';
import { ErrorMessage } from '#ui/ErrorMessage';
import { FieldRow } from '#ui/FieldRow';
import { focusOnceSettled } from '#ui/focus-once-settled';
import { FormButton } from '#ui/FormButton';
import { Section } from '#ui/Section';

/**
 * Asks for the password of an end-to-end encrypted budget, either to
 * download it or because its key changed on another device.
 */
export default function UnlockScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const closeSheets = useCloseSheets();
  const { cloudFileId, name } = useLocalSearchParams<{
    cloudFileId: string;
    name?: string;
  }>();
  const { budget } = useSession();
  const [password, setPassword] = useState('');
  const { run, running, error } = useAction();

  async function unlock() {
    const result = await run('unlock', async () => {
      const unlocked = await unlockBudget(cloudFileId, password);
      if (unlocked.error || budget) {
        return unlocked;
      }
      return downloadBudget(cloudFileId);
    });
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
          title={name ?? budget?.name}
          footer={t(
            "This budget is end-to-end encrypted. Enter its encryption password, which can be different from the server's.",
          )}
        >
          <FieldRow
            label={t('Encryption password')}
            isLabelHidden
            placeholder={t('Encryption password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            ref={focusOnceSettled}
            autoCapitalize="none"
            returnKeyType="go"
            onSubmitEditing={() => password && void unlock()}
          />
        </Section>
        <ErrorMessage message={error} />
        <FormButton>
          <Button
            label={t('Unlock')}
            isBusy={running != null}
            isDisabled={!password}
            onPress={() => void unlock()}
          />
        </FormButton>
      </ScreenScrollView>
    </>
  );
}
