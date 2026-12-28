import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { loadAccounts } from '#data/queries';
import {
  addAdjustment,
  finishReconciling,
  loadReconcileState,
  setCleared,
} from '#data/reconcile';
import { TRANSACTION_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { FormHeader } from '#navigation/FormHeader';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { AmountRow } from '#ui/AmountRow';
import { Button } from '#ui/Button';
import { formatDay } from '#ui/dates';
import { focusOnceSettled } from '#ui/focus-once-settled';
import { FormButton } from '#ui/FormButton';
import { Icon } from '#ui/Icon';
import { Amount, useMoneyFormat } from '#ui/money';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Segments } from '#ui/Segments';
import { useTheme } from '#ui/theme';
import { useConfirm } from '#ui/useConfirm';
import { useTask } from '#ui/useTask';

// Ticking off more than this at once is work for a bigger screen
const MAX_TRANSACTIONS = 100;

export default function ReconcileScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const confirm = useConfirm();
  const format = useMoneyFormat();
  const { isBusy, run } = useTask();
  const { id } = useLocalSearchParams<{ id: string }>();
  const accounts = useEngineData('accounts', loadAccounts, {
    tables: TRANSACTION_TABLES,
  });
  const state = useEngineData(`reconcile:${id}`, () => loadReconcileState(id), {
    tables: TRANSACTION_TABLES,
  });
  // Null until something was entered, so that it starts with what is expected
  const [typed, setTyped] = useState<number | null>(null);
  const [chosenIsDebt, setChosenIsDebt] = useState<boolean | null>(null);
  const account = accounts?.find(other => other.id === id);

  if (!account || !state) {
    return <FormHeader title={t('Reconcile')} />;
  }

  const { clearedBalance, transactions } = state;
  const isDebt = chosenIsDebt ?? clearedBalance < 0;
  const entered = typed ?? Math.abs(clearedBalance);
  const bankBalance = isDebt ? 0 - entered : entered;
  const difference = bankBalance - clearedBalance;

  function adjust() {
    confirm({
      title: t('Add a transaction of {{amount}}?', {
        amount: format(difference),
      }),
      message: t(
        'It makes the account match the bank. Look for missing or wrong transactions first.',
      ),
      action: t('Add'),
      onConfirm: () =>
        run(() =>
          addAdjustment(id, difference, t('Reconciliation balance adjustment')),
        ),
    });
  }

  return (
    <>
      <FormHeader title={account.name} />
      <ScreenScrollView>
        <Section
          footer={t(
            'Enter the balance your bank shows, then tap what is on the statement as well until nothing is missing.',
          )}
        >
          <AmountRow
            label={t('Balance at the bank')}
            value={entered}
            onChange={amount => setTyped(Math.abs(amount))}
            ref={focusOnceSettled}
          />
          <Row
            title={t('Cleared here')}
            value={<Amount value={clearedBalance} color="textSecondary" />}
          />
          <Row
            title={t('Difference')}
            value={
              difference === 0 ? (
                <Icon name="cleared" color={theme.positive} />
              ) : (
                <Amount value={difference} hasPlusSign color="warning" />
              )
            }
            accessibilityLabel={
              difference === 0 ? t('No difference') : undefined
            }
          />
        </Section>
        <FormButton>
          <Segments
            options={[
              { value: 'money', label: t('Money I have') },
              { value: 'debt', label: t('Money I owe') },
            ]}
            value={isDebt ? 'debt' : 'money'}
            onChange={value => setChosenIsDebt(value === 'debt')}
          />
        </FormButton>
        <FormButton>
          <Button
            label={t('Finish')}
            isBusy={isBusy}
            isDisabled={difference !== 0}
            onPress={() =>
              run(() => finishReconciling(id), {
                onDone: () => router.back(),
              })
            }
          />
          {difference !== 0 && (
            <Button
              variant="plain"
              label={t('Add a transaction for the difference')}
              isDisabled={isBusy}
              onPress={adjust}
            />
          )}
        </FormButton>
        {transactions.length > 0 && (
          <Section title={t('Not reconciled yet')}>
            {transactions.slice(0, MAX_TRANSACTIONS).map(transaction => (
              <Row
                key={transaction.id}
                title={transaction.payeeName ?? t('No payee')}
                subtitle={formatDay(transaction.date)}
                value={
                  <>
                    <Amount
                      value={transaction.amount}
                      color={transaction.amount > 0 ? 'positive' : 'text'}
                      hasPlusSign
                    />
                    <Icon
                      name={transaction.isCleared ? 'cleared' : 'uncleared'}
                      color={
                        transaction.isCleared
                          ? theme.positive
                          : theme.textTertiary
                      }
                    />
                  </>
                }
                accessibilityLabel={[
                  transaction.payeeName ?? t('No payee'),
                  format(transaction.amount),
                  formatDay(transaction.date),
                  transaction.isCleared ? t('Cleared') : t('Not cleared'),
                ].join(', ')}
                onPress={() =>
                  void setCleared(transaction.id, !transaction.isCleared)
                }
              />
            ))}
          </Section>
        )}
      </ScreenScrollView>
    </>
  );
}
