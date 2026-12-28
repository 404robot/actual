import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack, useRouter } from 'expo-router';

import { loadSchedules } from '#data/schedules';
import type { ListedSchedule } from '#data/schedules';
import { SCHEDULE_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { headerItems } from '#navigation/header-items';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { getStatusLabel } from '#schedules/labels';
import { usePullToSync } from '#session/usePullToSync';
import { formatDay } from '#ui/dates';
import { EmptyState } from '#ui/EmptyState';
import { Amount, useMoneyFormat } from '#ui/money';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Spinner } from '#ui/Spinner';

export default function SchedulesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const pullToSync = usePullToSync();
  const [isShowingCompleted, setIsShowingCompleted] = useState(false);
  const schedules = useEngineData('schedules', loadSchedules, {
    tables: SCHEDULE_TABLES,
  });
  const due = schedules?.filter(
    ({ status }) => status === 'due' || status === 'missed',
  );
  const later = schedules?.filter(
    ({ status }) => status === 'scheduled' || status === 'paid',
  );
  const completed = schedules?.filter(({ status }) => status === 'completed');

  return (
    <>
      <Stack.Screen
        options={headerItems({
          right: [
            {
              label: t('New schedule'),
              symbol: 'add',
              isPrimary: true,
              onPress: () => router.push('/edit-schedule'),
            },
          ],
        })}
      />
      <ScreenScrollView {...pullToSync}>
        {schedules == null && <Spinner />}
        {schedules?.length === 0 && (
          <EmptyState
            symbol="schedule"
            title={t('No schedules yet')}
            message={t(
              'Add your rent, salary and subscriptions to see what is coming.',
            )}
          />
        )}
        <ScheduleSection title={t('Due')} schedules={due} />
        <ScheduleSection title={t('Upcoming')} schedules={later} />
        {completed != null && completed.length > 0 && (
          <Section>
            <Row
              title={
                isShowingCompleted
                  ? t('Hide completed schedules')
                  : t('Show completed schedules')
              }
              isAction
              onPress={() => setIsShowingCompleted(!isShowingCompleted)}
            />
          </Section>
        )}
        {isShowingCompleted && (
          <ScheduleSection title={t('Completed')} schedules={completed} />
        )}
      </ScreenScrollView>
    </>
  );
}

type ScheduleSectionProps = {
  title: string;
  schedules: ListedSchedule[] | undefined;
};

function ScheduleSection({ title, schedules }: ScheduleSectionProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const format = useMoneyFormat();
  if (!schedules || schedules.length === 0) {
    return null;
  }
  return (
    <Section title={title}>
      {schedules.map(schedule => {
        const name = schedule.name ?? t('Without a name');
        const details = [
          getStatusLabel(t, schedule.status),
          schedule.status === 'due' ? null : formatDay(schedule.nextDate),
          schedule.accountName,
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          <Row
            key={schedule.id}
            title={name}
            subtitle={details}
            isDimmed={schedule.status === 'completed'}
            accessibilityLabel={[name, format(schedule.amount), details].join(
              ', ',
            )}
            value={
              <Amount
                value={schedule.amount}
                color={schedule.amount > 0 ? 'positive' : 'text'}
                hasPlusSign
              />
            }
            hasChevron
            onPress={() =>
              router.push({
                pathname: '/edit-schedule',
                params: { scheduleId: schedule.id },
              })
            }
          />
        );
      })}
    </Section>
  );
}
