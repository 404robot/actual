import '#i18n';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { useStackOptions } from '#navigation/useStackOptions';
import { start } from '#session/actions';
import { useSession } from '#session/session';
import { useAutomaticSync } from '#session/useAutomaticSync';
import { Button } from '#ui/Button';
import { EmptyState } from '#ui/EmptyState';
import { MoneyFormatProvider } from '#ui/money';
import { useTheme } from '#ui/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useTheme();
  const { status, budget } = useSession();
  useAutomaticSync();

  useEffect(() => {
    void start();
  }, []);

  useEffect(() => {
    if (status !== 'starting') {
      void SplashScreen.hideAsync();
    }
  }, [status]);

  return (
    <GestureHandlerRootView>
      <ThemeProvider value={theme.isDark ? DarkTheme : DefaultTheme}>
        {/* oxlint-disable-next-line react/style-prop-object -- not a style */}
        <StatusBar style="auto" />
        {status === 'failed' && <StartFailed />}
        {status === 'ready' &&
          (budget ? (
            // Everything about one budget goes away with it
            <MoneyFormatProvider key={budget.id}>
              <Screens />
            </MoneyFormatProvider>
          ) : (
            <Screens />
          ))}
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function Screens() {
  const { t } = useTranslation();
  const options = useStackOptions();
  const { budget, isSetUp } = useSession();
  const hasBudget = budget != null;
  const home = hasBudget ? '(tabs)' : isSetUp ? 'budgets' : 'welcome';
  return (
    <Stack screenOptions={options}>
      <Stack.Protected guard={home === '(tabs)'} redirectTo={home}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={home === 'budgets'} redirectTo={home}>
        <Stack.Screen name="budgets" options={{ title: t('Budgets') }} />
      </Stack.Protected>
      <Stack.Protected guard={home === 'welcome'} redirectTo={home}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={hasBudget}>
        <Stack.Screen
          name="transaction"
          options={{ presentation: 'modal', headerShown: false }}
        />
        <Stack.Screen
          name="category"
          options={{
            presentation: 'formSheet',
            headerShown: false,
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
          }}
        />
        <Stack.Screen
          name="new-account"
          options={{ presentation: 'modal', title: t('New account') }}
        />
        {/* These set their own title */}
        {[
          'edit-account',
          'reconcile',
          'edit-category',
          'edit-group',
          'edit-payee',
          'edit-schedule',
          'move-money',
          'month',
          'choose',
        ].map(name => (
          <Stack.Screen
            key={name}
            name={name}
            options={{ presentation: 'modal', title: '' }}
          />
        ))}
      </Stack.Protected>
      <Stack.Screen
        name="new-budget"
        options={{ presentation: 'modal', title: t('New budget') }}
      />
      <Stack.Screen
        name="server"
        options={{ presentation: 'modal', title: t('Server') }}
      />
      <Stack.Screen
        name="sign-in"
        options={{ presentation: 'modal', title: t('Sign in') }}
      />
      <Stack.Screen
        name="unlock"
        options={{ presentation: 'modal', title: t('Encrypted budget') }}
      />
    </Stack>
  );
}

function StartFailed() {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        backgroundColor: theme.groupedBackground,
      }}
    >
      <EmptyState
        symbol="problem"
        title={t('Actual could not start')}
        message={t('Your budgets are still on this phone.')}
      >
        <Button
          variant="plain"
          label={t('Try again')}
          onPress={() => void start()}
        />
      </EmptyState>
    </View>
  );
}
