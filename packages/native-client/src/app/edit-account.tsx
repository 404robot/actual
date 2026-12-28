import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { send } from '@actual-app/core/native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { loadCategoryGroups } from '#data/categories';
import { loadAccounts } from '#data/queries';
import type { AccountSummary } from '#data/queries';
import { TRANSACTION_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { FormHeader } from '#navigation/FormHeader';
import { openPicker } from '#navigation/picker';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { FieldRow } from '#ui/FieldRow';
import { useMoneyFormat } from '#ui/money';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { useConfirm } from '#ui/useConfirm';
import { useTask } from '#ui/useTask';

export default function EditAccountScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const accounts = useEngineData('accounts', loadAccounts, {
    tables: TRANSACTION_TABLES,
  });
  const account = accounts?.find(other => other.id === id);
  return accounts && account ? (
    <AccountForm account={account} accounts={accounts} />
  ) : (
    <FormHeader title={t('Account')} />
  );
}

type AccountFormProps = { account: AccountSummary; accounts: AccountSummary[] };

function AccountForm({ account, accounts }: AccountFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const confirm = useConfirm();
  const format = useMoneyFormat();
  const { isBusy, run } = useTask();
  const [name, setName] = useState(account.name);
  const { id } = account;

  function close(transferAccountId?: string, categoryId?: string) {
    // It may be gone altogether, and its screen with it
    run(() => send('account-close', { id, transferAccountId, categoryId }), {
      onDone: () => router.dismissTo('/accounts'),
    });
  }

  async function chooseCategory(transferAccountId: string) {
    const groups = await loadCategoryGroups();
    openPicker({
      title: t('Category for the transfer'),
      sections: groups
        .filter(group => !group.isHidden)
        .map(group => ({
          id: group.id,
          title: group.name,
          options: group.categories.filter(category => !category.isHidden),
        })),
      selectedId: null,
      isRequired: true,
      hasSearch: true,
      onSelect: category => category && close(transferAccountId, category.id),
    });
  }

  function chooseAccount() {
    const others = accounts.filter(other => other.id !== id && !other.isClosed);
    openPicker({
      title: t('Move the balance to'),
      sections: [
        {
          id: 'on-budget',
          title: t('On budget'),
          options: others.filter(other => !other.isOffBudget),
        },
        {
          id: 'off-budget',
          title: t('Off budget'),
          options: others.filter(other => other.isOffBudget),
        },
      ],
      selectedId: null,
      isRequired: true,
      onSelect: chosen => {
        const target = others.find(other => other.id === chosen?.id);
        if (!target) {
          return;
        }
        // Money that leaves the budget needs a category
        if (!account.isOffBudget && target.isOffBudget) {
          // The first list has to be gone before the next one can open
          setTimeout(() => void chooseCategory(target.id), 600);
        } else {
          close(target.id);
        }
      },
    });
  }

  function startClosing() {
    const hasBalance = account.balance !== 0;
    confirm({
      title: t('Close "{{name}}"?', { name: account.name }),
      message: hasBalance
        ? t(
            'It still has {{balance}}. Choose the account that gets the money, or takes over the debt.',
            { balance: format(account.balance) },
          )
        : t(
            'Its transactions stay. An account without any transactions is deleted.',
          ),
      action: hasBalance ? t('Choose account') : t('Close account'),
      isDestructive: !hasBalance,
      onConfirm: hasBalance ? chooseAccount : () => close(),
    });
  }

  return (
    <>
      <FormHeader
        title={t('Account')}
        onSave={() =>
          run(() => send('account-update', { id, name: name.trim() }), {
            onDone: () => router.back(),
          })
        }
        isSaveDisabled={isBusy || name.trim() === ''}
      />
      <ScreenScrollView>
        <Section title={t('Name')}>
          <FieldRow
            label={t('Name')}
            isLabelHidden
            placeholder={t('Name')}
            value={name}
            onChangeText={setName}
          />
        </Section>
        <Section>
          {account.isClosed ? (
            <Row
              title={t('Reopen account')}
              isAction
              onPress={() =>
                run(() => send('account-reopen', { id }), {
                  onDone: () => router.back(),
                })
              }
            />
          ) : (
            <Row
              title={t('Close account')}
              isDestructive
              onPress={startClosing}
            />
          )}
        </Section>
      </ScreenScrollView>
    </>
  );
}
