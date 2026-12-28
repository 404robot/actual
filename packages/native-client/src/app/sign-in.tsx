import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack, useLocalSearchParams } from 'expo-router';

import { headerItems } from '#navigation/header-items';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { useCloseSheets } from '#navigation/useCloseSheets';
import {
  createServerPassword,
  getLoginMethods,
  signInWithPassword,
} from '#session/actions';
import type { LoginMethod } from '#session/actions';
import { signInWithOpenId } from '#session/open-id';
import { useSession } from '#session/session';
import { useAction } from '#session/useAction';
import { Button } from '#ui/Button';
import { ErrorMessage } from '#ui/ErrorMessage';
import { FieldRow } from '#ui/FieldRow';
import { focusOnceSettled } from '#ui/focus-once-settled';
import { FormButton } from '#ui/FormButton';
import { Section } from '#ui/Section';
import { Spinner } from '#ui/Spinner';

export default function SignInScreen() {
  const { t } = useTranslation();
  const close = useCloseSheets();
  const { serverUrl } = useSession();
  // A server that was just installed has no password yet
  const isNewServer = useLocalSearchParams().isNewServer === 'yes';
  const [methods, setMethods] = useState<LoginMethod[] | null>(null);
  const [password, setPassword] = useState('');
  const { run, running, error } = useAction();

  useEffect(() => {
    let isActive = true;
    void getLoginMethods().then(result => {
      if (isActive) {
        setMethods(result);
      }
    });
    return () => {
      isActive = false;
    };
  }, []);

  async function submitPassword() {
    const result = await run('sign in', () =>
      isNewServer
        ? createServerPassword(password)
        : signInWithPassword(password),
    );
    if (result) {
      close();
    }
  }

  async function submitOpenId() {
    const result = await run('sign in with OpenID', signInWithOpenId);
    if (result && !result.isCancelled) {
      close();
    }
  }

  // Also when the server can't tell right now
  const hasPassword =
    !methods?.length || methods.some(({ method }) => method === 'password');
  const openId = methods?.find(({ method }) => method === 'openid');
  const unsupported =
    methods != null && methods.length > 0 && !hasPassword && !openId;

  return (
    <>
      <Stack.Screen
        options={{
          title: isNewServer ? t('Set up server') : t('Sign in'),
          ...headerItems({
            left: [{ label: t('Cancel'), symbol: 'close', onPress: close }],
          }),
        }}
      />
      <ScreenScrollView>
        {methods == null && <Spinner />}
        {methods != null && hasPassword && (
          <Section
            title={serverUrl ?? undefined}
            footer={
              isNewServer
                ? t(
                    'This server is new. Choose the password that all your devices will use to connect to it.',
                  )
                : undefined
            }
          >
            <FieldRow
              label={t('Password')}
              isLabelHidden
              placeholder={t('Password')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              ref={focusOnceSettled}
              autoCapitalize="none"
              textContentType={isNewServer ? 'newPassword' : 'password'}
              autoComplete={isNewServer ? 'new-password' : 'current-password'}
              returnKeyType="go"
              onSubmitEditing={() => password && void submitPassword()}
            />
          </Section>
        )}
        <ErrorMessage
          message={
            unsupported
              ? t(
                  'This server asks for a way to sign in that this app does not support yet.',
                )
              : error
          }
        />
        {methods != null && (
          <FormButton>
            {hasPassword && (
              <Button
                label={isNewServer ? t('Set password') : t('Sign in')}
                isBusy={running === 'sign in'}
                isDisabled={!password}
                onPress={() => void submitPassword()}
              />
            )}
            {openId && (
              <Button
                variant={hasPassword ? 'tinted' : 'filled'}
                label={t('Sign in with {{provider}}', {
                  provider: openId.displayName || 'OpenID',
                })}
                isBusy={running === 'sign in with OpenID'}
                onPress={() => void submitOpenId()}
              />
            )}
          </FormButton>
        )}
      </ScreenScrollView>
    </>
  );
}
