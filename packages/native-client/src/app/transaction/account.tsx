import { useTranslation } from 'react-i18next';

import { useDraft } from '#transactions/DraftContext';
import { PickerScreen } from '#transactions/PickerScreen';

export default function AccountPicker() {
  const { t } = useTranslation();
  const { draft, choices, change } = useDraft();
  const open = choices.accounts.filter(account => !account.isClosed);
  return (
    <PickerScreen
      sections={[
        {
          id: 'on-budget',
          title: t('On budget'),
          options: open.filter(account => !account.isOffBudget),
        },
        {
          id: 'off-budget',
          title: t('Off budget'),
          options: open.filter(account => account.isOffBudget),
        },
      ]}
      selectedId={draft.accountId}
      onSelect={account => change({ accountId: account?.id ?? null })}
    />
  );
}
