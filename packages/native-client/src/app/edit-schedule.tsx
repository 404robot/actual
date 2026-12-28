import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { send } from '@actual-app/core/native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  createScheduleDraft,
  deleteSchedule,
  loadSchedule,
  loadSchedules,
  postSchedule,
  REPEATS,
  saveSchedule,
  setScheduleCompleted,
  skipSchedule,
} from '#data/schedules';
import type { Repeat, SavedSchedule, ScheduleDraft } from '#data/schedules';
import { SCHEDULE_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { FormHeader } from '#navigation/FormHeader';
import { openPicker } from '#navigation/picker';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { getRepeatLabel, getStatusLabel } from '#schedules/labels';
import { loadDraftChoices } from '#transactions/draft';
import type { DraftChoices } from '#transactions/draft';
import { AmountRow } from '#ui/AmountRow';
import { DateRow } from '#ui/DateRow';
import { formatDay } from '#ui/dates';
import { FieldRow } from '#ui/FieldRow';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Segments } from '#ui/Segments';
import { SwitchRow } from '#ui/SwitchRow';
import { useConfirm } from '#ui/useConfirm';
import { useTask } from '#ui/useTask';

export default function EditScheduleScreen() {
  const { t } = useTranslation();
  const { scheduleId } = useLocalSearchParams<{ scheduleId?: string }>();
  const data = useEngineData(
    `schedule:${scheduleId}`,
    async () => ({
      saved: scheduleId ? await loadSchedule(scheduleId) : null,
      choices: await loadDraftChoices(),
    }),
    { tables: SCHEDULE_TABLES },
  );
  return data && (data.saved || !scheduleId) ? (
    <ScheduleForm saved={data.saved} choices={data.choices} />
  ) : (
    <FormHeader title={t('Schedule')} />
  );
}

type ScheduleFormProps = { saved: SavedSchedule | null; choices: DraftChoices };

function ScheduleForm({ saved, choices }: ScheduleFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { isBusy, run } = useTask();
  const [draft, setDraft] = useState<ScheduleDraft>(
    () => saved ?? createScheduleDraft(),
  );
  const payee = choices.payees.find(({ id }) => id === draft.payeeId);
  const account = choices.accounts.find(({ id }) => id === draft.accountId);

  function change(changes: Partial<ScheduleDraft>) {
    setDraft(current => ({ ...current, ...changes }));
  }

  async function save() {
    const name = draft.name.trim();
    const schedules = name ? await loadSchedules() : [];
    const isTaken = schedules.some(
      schedule => schedule.name === name && schedule.id !== saved?.id,
    );
    run(() => saveSchedule({ ...draft, name }, saved), {
      onDone: () => router.back(),
      failure: isTaken
        ? t('There already is a schedule with this name.')
        : undefined,
    });
  }

  function choosePayee() {
    openPicker({
      title: t('Payee'),
      sections: [
        {
          id: 'payees',
          options: choices.payees.filter(
            ({ transferAccountId }) => !transferAccountId,
          ),
        },
        {
          id: 'transfers',
          title: t('Transfer to or from'),
          options: choices.payees.filter(
            ({ transferAccountId }) =>
              transferAccountId && transferAccountId !== draft.accountId,
          ),
        },
      ],
      selectedId: draft.payeeId,
      hasSearch: true,
      onSelect: chosen => change({ payeeId: chosen?.id ?? null }),
      onCreate: name =>
        run(async () => {
          change({ payeeId: await send('payee-create', { name }) });
        }),
    });
  }

  function chooseAccount() {
    const open = choices.accounts.filter(({ isClosed }) => !isClosed);
    openPicker({
      title: t('Account'),
      sections: [{ id: 'accounts', options: open }],
      selectedId: draft.accountId,
      isRequired: true,
      onSelect: chosen => change({ accountId: chosen?.id ?? null }),
    });
  }

  function chooseRepeat() {
    const repeats: Repeat[] = [
      ...REPEATS,
      ...(saved?.repeat === 'custom' ? (['custom'] as const) : []),
    ];
    openPicker({
      title: t('Repeat'),
      sections: [
        {
          id: 'repeats',
          options: repeats.map(repeat => ({
            id: repeat,
            name: getRepeatLabel(t, repeat),
          })),
        },
      ],
      selectedId: draft.repeat,
      isRequired: true,
      onSelect: chosen => chosen && change({ repeat: chosen.id as Repeat }),
    });
  }

  return (
    <>
      <FormHeader
        title={saved ? t('Schedule') : t('New schedule')}
        onSave={() => void save()}
        isSaveDisabled={isBusy || !draft.accountId || draft.amount === 0}
      />
      <ScreenScrollView>
        {saved && <ScheduleActions saved={saved} />}
        <Section>
          <FieldRow
            label={t('Name')}
            placeholder={payee?.name ?? t('Rent')}
            value={draft.name}
            onChangeText={name => change({ name })}
          />
          <Row
            title={t('Payee')}
            value={payee?.name ?? t('None')}
            hasChevron
            onPress={choosePayee}
          />
          <Row
            title={t('Account')}
            value={account?.name ?? t('Choose')}
            hasChevron
            onPress={chooseAccount}
          />
        </Section>
        <View style={styles.direction}>
          <Segments
            options={[
              { value: 'expense', label: t('Expense') },
              { value: 'income', label: t('Income') },
            ]}
            value={draft.isExpense ? 'expense' : 'income'}
            onChange={value => change({ isExpense: value === 'expense' })}
          />
        </View>
        <Section>
          <AmountRow
            label={t('Amount')}
            value={draft.amount}
            onChange={amount => change({ amount: Math.abs(amount) })}
          />
          <SwitchRow
            title={t('Amount varies')}
            subtitle={t('Also matches payments of about this much')}
            value={draft.isApproximate}
            onChange={isApproximate => change({ isApproximate })}
          />
        </Section>
        <Section>
          <DateRow
            label={draft.repeat === 'never' ? t('Date') : t('First time')}
            value={draft.date}
            onChange={date => change({ date })}
          />
          <Row
            title={t('Repeat')}
            value={getRepeatLabel(t, draft.repeat)}
            hasChevron
            onPress={chooseRepeat}
          />
        </Section>
        <Section>
          <SwitchRow
            title={t('Add automatically')}
            subtitle={t('Adds the transaction on the day it is due')}
            value={draft.postsTransaction}
            onChange={postsTransaction => change({ postsTransaction })}
          />
        </Section>
        {saved && <DeleteSection id={saved.id!} />}
      </ScreenScrollView>
    </>
  );
}

function ScheduleActions({ saved }: { saved: SavedSchedule }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { isBusy, run } = useTask();
  const { status, nextDate, repeat, accountId } = saved;
  const id = saved.id!;
  const isCompleted = status === 'completed';
  const isPaid = status === 'paid';

  function perform(action: () => Promise<unknown>) {
    if (!isBusy) {
      run(action, { onDone: () => router.back() });
    }
  }

  return (
    <Section>
      <Row
        title={isCompleted ? t('Last time') : t('Next time')}
        subtitle={getStatusLabel(t, status)}
        value={formatDay(nextDate)}
      />
      {!isCompleted && !isPaid && accountId && (
        <Row
          title={t('Add transaction for this date')}
          isAction
          onPress={() => perform(() => postSchedule(id, false))}
        />
      )}
      {!isCompleted && !isPaid && accountId && status !== 'due' && (
        <Row
          title={t('Add transaction with today as the date')}
          isAction
          onPress={() => perform(() => postSchedule(id, true))}
        />
      )}
      {!isCompleted && repeat !== 'never' && (
        <Row
          title={t('Skip this time')}
          isAction
          onPress={() => perform(() => skipSchedule(id))}
        />
      )}
      <Row
        title={isCompleted ? t('Start again') : t('Mark as completed')}
        isAction
        onPress={() => perform(() => setScheduleCompleted(id, !isCompleted))}
      />
    </Section>
  );
}

function DeleteSection({ id }: { id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const confirm = useConfirm();
  const { run } = useTask();
  return (
    <Section>
      <Row
        title={t('Delete schedule')}
        isDestructive
        onPress={() =>
          confirm({
            title: t('Delete this schedule?'),
            message: t('Transactions it already added stay.'),
            action: t('Delete'),
            isDestructive: true,
            onConfirm: () =>
              run(() => deleteSchedule(id), { onDone: () => router.back() }),
          })
        }
      />
    </Section>
  );
}

const styles = StyleSheet.create({
  direction: { marginHorizontal: 16, marginBottom: 20 },
});
