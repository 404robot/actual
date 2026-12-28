import { useTranslation } from 'react-i18next';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useRouter } from 'expo-router';

import { continueWithoutServer, createDemoBudget } from '#session/actions';
import { useAction } from '#session/useAction';
import appIcon from '#ui/app-icon.png';
import { Button } from '#ui/Button';
import { ErrorMessage } from '#ui/ErrorMessage';
import { Text } from '#ui/Text';
import { useTheme } from '#ui/theme';

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { run, running, error } = useAction();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.groupedBackground }}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Image source={appIcon} style={styles.icon} accessible={false} />
          <Text variant="largeTitle" accessibilityRole="header">
            {t('Actual Budget')}
          </Text>
          <Text color="textSecondary" style={styles.centered}>
            {t(
              'Your budget lives on this phone and works without a connection. Connect your own server to keep it in sync with your other devices.',
            )}
          </Text>
        </View>
        <ErrorMessage message={error} />
        <View style={styles.buttons}>
          <Button
            label={t('Connect to a server')}
            onPress={() => router.push('/server')}
          />
          <Button
            variant="tinted"
            label={t('Use without a server')}
            isBusy={running === 'continue without a server'}
            onPress={() =>
              void run('continue without a server', async () => {
                await continueWithoutServer();
                return {};
              })
            }
          />
          <Button
            variant="plain"
            label={t('View demo')}
            isBusy={running === 'open the demo'}
            onPress={() =>
              void run('open the demo', async () => {
                await continueWithoutServer();
                await createDemoBudget();
                return {};
              })
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: 24, maxWidth: 560, alignSelf: 'center' },
  intro: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 32,
  },
  icon: { width: 112, height: 112, borderRadius: 26, marginBottom: 12 },
  centered: { textAlign: 'center' },
  buttons: { gap: 12 },
});
