import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack, useRouter } from 'expo-router';

import { headerItems } from '#navigation/header-items';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { connectToServer, normalizeServerUrl } from '#session/actions';
import { useSession } from '#session/session';
import { useAction } from '#session/useAction';
import { Button } from '#ui/Button';
import { ErrorMessage } from '#ui/ErrorMessage';
import { FieldRow } from '#ui/FieldRow';
import { focusOnceSettled } from '#ui/focus-once-settled';
import { FormButton } from '#ui/FormButton';
import { Section } from '#ui/Section';

export default function ServerScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { serverUrl } = useSession();
  const [url, setUrl] = useState(serverUrl ?? '');
  const { run, running, error } = useAction();
  const isEmpty = url.trim() === '';
  const isInsecure = !isEmpty && /^http:/i.test(normalizeServerUrl(url));

  async function connect() {
    const result = await run('connect', () => connectToServer(url));
    if (result) {
      router.replace({
        pathname: '/sign-in',
        params: { isNewServer: result.needsBootstrap ? 'yes' : 'no' },
      });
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
          title={t('Server address')}
          footer={
            isInsecure
              ? t(
                  'This connection is not encrypted. Anyone on the same network can read your budget and password, so only use http at home.',
                )
              : t(
                  'The address you open in a browser to use Actual, for example https://budget.example.com.',
                )
          }
        >
          <FieldRow
            label={t('Server address')}
            isLabelHidden
            value={url}
            onChangeText={setUrl}
            placeholder="https://budget.example.com"
            keyboardType="url"
            textContentType="URL"
            autoCapitalize="none"
            autoCorrect={false}
            ref={focusOnceSettled}
            returnKeyType="go"
            onSubmitEditing={() => !isEmpty && void connect()}
          />
        </Section>
        <ErrorMessage message={error} />
        <FormButton>
          <Button
            label={t('Continue')}
            isBusy={running != null}
            isDisabled={isEmpty}
            onPress={() => void connect()}
          />
        </FormButton>
      </ScreenScrollView>
    </>
  );
}
