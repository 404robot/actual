import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { deletePayees, loadPayees, mergePayee, savePayee } from '#data/payees';
import type { EditablePayee } from '#data/payees';
import { useEngineData } from '#data/useEngineData';
import { FormHeader } from '#navigation/FormHeader';
import { openPicker } from '#navigation/picker';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { FieldRow } from '#ui/FieldRow';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { SwitchRow } from '#ui/SwitchRow';
import { useConfirm } from '#ui/useConfirm';
import { useTask } from '#ui/useTask';

export default function EditPayeeScreen() {
  const { t } = useTranslation();
  const { payeeId } = useLocalSearchParams<{ payeeId: string }>();
  const payees = useEngineData('payees', loadPayees, { tables: ['payees'] });
  const payee = payees?.find(({ id }) => id === payeeId);
  return payees && payee ? (
    <PayeeForm payee={payee} payees={payees} />
  ) : (
    <FormHeader title={t('Payee')} />
  );
}

type PayeeFormProps = { payee: EditablePayee; payees: EditablePayee[] };

function PayeeForm({ payee, payees }: PayeeFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const confirm = useConfirm();
  const { isBusy, run } = useTask();
  const [name, setName] = useState(payee.name);
  const [isFavorite, setIsFavorite] = useState(payee.isFavorite);
  const close = () => router.back();

  return (
    <>
      <FormHeader
        title={t('Payee')}
        onSave={() =>
          run(
            () => savePayee({ id: payee.id, name: name.trim(), isFavorite }),
            { onDone: close },
          )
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
          <SwitchRow
            title={t('Favorite')}
            value={isFavorite}
            onChange={setIsFavorite}
          />
        </Section>
        <Section
          footer={t(
            'Merging moves all transactions and rules to the other one.',
          )}
        >
          <Row
            title={t('Merge into another payee')}
            isAction
            onPress={() =>
              openPicker({
                title: t('Merge into'),
                sections: [
                  {
                    id: 'payees',
                    options: payees.filter(({ id }) => id !== payee.id),
                  },
                ],
                selectedId: null,
                hasSearch: true,
                onSelect: target =>
                  target &&
                  run(() => mergePayee(payee.id, target.id), {
                    onDone: close,
                  }),
              })
            }
          />
          <Row
            title={t('Delete payee')}
            isDestructive
            onPress={() =>
              confirm({
                title: t('Delete "{{name}}"?', { name: payee.name }),
                message: t('Its transactions stay, without a payee.'),
                action: t('Delete'),
                isDestructive: true,
                onConfirm: () =>
                  run(() => deletePayees([payee.id]), { onDone: close }),
              })
            }
          />
        </Section>
      </ScreenScrollView>
    </>
  );
}
