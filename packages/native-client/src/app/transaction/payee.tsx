import { useTranslation } from 'react-i18next';

import { useDraft } from '#transactions/DraftContext';
import { PickerScreen } from '#transactions/PickerScreen';

export default function PayeePicker() {
  const { t } = useTranslation();
  const { draft, choices, choosePayee } = useDraft();
  const closedAccounts = new Set(
    choices.accounts.filter(({ isClosed }) => isClosed).map(({ id }) => id),
  );
  return (
    <PickerScreen
      hasSearch
      sections={[
        {
          id: 'payees',
          options: choices.payees.filter(payee => !payee.transferAccountId),
        },
        {
          id: 'transfers',
          title: t('Transfer to or from'),
          options: choices.payees.filter(
            ({ transferAccountId }) =>
              // A transfer has no categories to split it over
              draft.splits.length === 0 &&
              transferAccountId != null &&
              transferAccountId !== draft.accountId &&
              !closedAccounts.has(transferAccountId),
          ),
        },
      ]}
      selectedId={draft.payee && 'id' in draft.payee ? draft.payee.id : null}
      onSelect={choosePayee}
      onCreate={newName => choosePayee({ newName })}
    />
  );
}
