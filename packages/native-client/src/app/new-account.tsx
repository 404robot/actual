import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Alert, StyleSheet, Switch, View } from 'react-native';

import { send, util } from '@actual-app/core/native';
import { Stack, useRouter } from 'expo-router';

import { headerItems } from '#navigation/header-items';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { AmountInput } from '#ui/AmountInput';
import { FieldRow } from '#ui/FieldRow';
import { focusOnceSettled } from '#ui/focus-once-settled';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Segments } from '#ui/Segments';
import { Text } from '#ui/Text';
import { useTheme } from '#ui/theme';

export default function NewAccountScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const [name, setName] = useState('');
  const [balance, setBalance] = useState(0);
  const [isDebt, setIsDebt] = useState(false);
  const [isOffBudget, setIsOffBudget] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function create() {
    setIsSaving(true);
    try {
      await send('account-create', {
        name: name.trim(),
        balance: util.integerToAmount(isDebt ? -balance : balance),
        offBudget: isOffBudget,
      });
      router.back();
    } catch (error) {
      console.error('Could not create the account', error);
      setIsSaving(false);
      Alert.alert(t('That did not work'), t('Nothing was changed. Try again.'));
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
          right: [
            {
              label: t('Create'),
              symbol: 'confirm',
              isPrimary: true,
              isDisabled: isSaving || name.trim() === '',
              onPress: () => void create(),
            },
          ],
        })}
      />
      <ScreenScrollView>
        <Section title={t('Name')}>
          <FieldRow
            label={t('Name')}
            isLabelHidden
            placeholder={t('Checking')}
            value={name}
            onChangeText={setName}
            ref={focusOnceSettled}
          />
        </Section>
        <View style={styles.segments}>
          <Segments
            options={[
              { value: 'money', label: t('Money I have') },
              { value: 'debt', label: t('Money I owe') },
            ]}
            value={isDebt ? 'debt' : 'money'}
            onChange={value => setIsDebt(value === 'debt')}
          />
        </View>
        <Section>
          <View style={styles.balance}>
            <Text>
              <Trans>Balance now</Trans>
            </Text>
            <AmountInput
              accessibilityLabel={t('Balance now')}
              value={balance}
              onChange={amount => setBalance(Math.abs(amount))}
              style={styles.input}
            />
          </View>
        </Section>
        <Section
          footer={t(
            "For money you don't spend from day to day, such as investments or a mortgage. It does not count towards your budget.",
          )}
        >
          <Row
            title={t('Off budget')}
            value={
              <Switch
                accessibilityLabel={t('Off budget')}
                value={isOffBudget}
                trackColor={{ true: theme.accentFill }}
                onValueChange={setIsOffBudget}
              />
            }
          />
        </Section>
      </ScreenScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  segments: { marginHorizontal: 16, marginBottom: 20 },
  balance: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  input: { flex: 1, textAlign: 'right', paddingVertical: 12 },
});
