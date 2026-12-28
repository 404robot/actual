import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  deleteGroup,
  isCategoryUsed,
  loadCategoryGroups,
  saveGroup,
} from '#data/categories';
import type { EditableGroup } from '#data/categories';
import { CATEGORY_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { FormHeader } from '#navigation/FormHeader';
import { openPicker } from '#navigation/picker';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { FieldRow } from '#ui/FieldRow';
import { focusOnceSettled } from '#ui/focus-once-settled';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { SwitchRow } from '#ui/SwitchRow';
import { useConfirm } from '#ui/useConfirm';
import { useTask } from '#ui/useTask';

export default function EditGroupScreen() {
  const { t } = useTranslation();
  const { groupId } = useLocalSearchParams<{ groupId?: string }>();
  const groups = useEngineData('category-groups', loadCategoryGroups, {
    tables: CATEGORY_TABLES,
  });
  const group = groups?.find(({ id }) => id === groupId) ?? null;
  return groups && (group || !groupId) ? (
    <GroupForm group={group} groups={groups} />
  ) : (
    <FormHeader title={t('Group')} />
  );
}

type GroupFormProps = { group: EditableGroup | null; groups: EditableGroup[] };

function GroupForm({ group, groups }: GroupFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const confirm = useConfirm();
  const { isBusy, run } = useTask();
  const [name, setName] = useState(group?.name ?? '');
  const [isHidden, setIsHidden] = useState(group?.isHidden ?? false);

  function save() {
    const isTaken = groups.some(
      other =>
        other.id !== group?.id &&
        other.name.toLowerCase() === name.trim().toLowerCase(),
    );
    run(() => saveGroup(group, { name: name.trim(), isHidden }), {
      onDone: () => router.back(),
      failure: isTaken
        ? t('There already is a group with this name.')
        : undefined,
    });
  }

  async function startDelete({
    id,
    name: deletedName,
    categories,
  }: EditableGroup) {
    const used = await Promise.all(
      categories.map(category => isCategoryUsed(category.id)),
    );
    if (used.includes(true)) {
      confirm({
        title: t('Delete "{{name}}" and its categories?', {
          name: deletedName,
        }),
        message: t(
          'Choose a category for their transactions and budgeted money.',
        ),
        action: t('Choose'),
        onConfirm: () =>
          openPicker({
            title: t('Move everything to'),
            sections: groups
              .filter(other => other.id !== id && !other.isIncome)
              .map(other => ({
                id: other.id,
                title: other.name,
                options: other.categories,
              })),
            selectedId: null,
            hasSearch: true,
            onSelect: target =>
              run(() => deleteGroup(id, target?.id), {
                onDone: () => router.back(),
              }),
          }),
      });
      return;
    }
    confirm({
      title: t('Delete "{{name}}" and its categories?', { name: deletedName }),
      action: t('Delete'),
      isDestructive: true,
      onConfirm: () =>
        run(() => deleteGroup(id), { onDone: () => router.back() }),
    });
  }

  return (
    <>
      <FormHeader
        title={group ? t('Group') : t('New group')}
        onSave={save}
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
            ref={group ? undefined : focusOnceSettled}
          />
        </Section>
        {/* A budget can't do without its income group */}
        {group && !group.isIncome && (
          <Section>
            <SwitchRow
              title={t('Hidden')}
              subtitle={t('Takes all its categories off the budget')}
              value={isHidden}
              onChange={setIsHidden}
            />
          </Section>
        )}
        {group && !group.isIncome && (
          <Section>
            <Row
              title={t('Delete group')}
              isDestructive
              onPress={() => void startDelete(group)}
            />
          </Section>
        )}
      </ScreenScrollView>
    </>
  );
}
