import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  deleteCategory,
  isCategoryUsed,
  loadCategoryGroups,
  saveCategory,
} from '#data/categories';
import type { EditableCategory, EditableGroup } from '#data/categories';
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

export default function EditCategoryScreen() {
  const { t } = useTranslation();
  const { categoryId, groupId } = useLocalSearchParams<{
    categoryId?: string;
    groupId?: string;
  }>();
  const groups = useEngineData('category-groups', loadCategoryGroups, {
    tables: CATEGORY_TABLES,
  });
  const category =
    groups
      ?.flatMap(group => group.categories)
      .find(({ id }) => id === categoryId) ?? null;
  const group = groups?.find(({ id }) => id === (category?.groupId ?? groupId));
  return groups && group ? (
    <CategoryForm category={category} group={group} groups={groups} />
  ) : (
    <FormHeader title={t('Category')} />
  );
}

type CategoryFormProps = {
  category: EditableCategory | null;
  group: EditableGroup;
  groups: EditableGroup[];
};

function CategoryForm({ category, group, groups }: CategoryFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const confirm = useConfirm();
  const { isBusy, run } = useTask();
  const [name, setName] = useState(category?.name ?? '');
  const [groupId, setGroupId] = useState(group.id);
  const [isHidden, setIsHidden] = useState(category?.isHidden ?? false);
  // Income and spending are never mixed
  const sameKind = groups.filter(({ isIncome }) => isIncome === group.isIncome);

  function save() {
    const isTaken = groups
      .find(({ id }) => id === groupId)
      ?.categories.some(
        other =>
          other.id !== category?.id &&
          other.name.toLowerCase() === name.trim().toLowerCase(),
      );
    run(
      () =>
        saveCategory(
          category,
          { name: name.trim(), groupId, isHidden },
          group.isIncome,
        ),
      {
        onDone: () => router.back(),
        failure: isTaken
          ? t('There already is a category with this name in the group.')
          : undefined,
      },
    );
  }

  async function startDelete({ id, name: deletedName }: EditableCategory) {
    const others = sameKind.map(({ id: otherId, name: title, categories }) => ({
      id: otherId,
      title,
      options: categories.filter(other => other.id !== id),
    }));
    if (await isCategoryUsed(id)) {
      confirm({
        title: t('Delete "{{name}}"?', { name: deletedName }),
        message: t(
          'Choose another category for its transactions and budgeted money.',
        ),
        action: t('Choose'),
        onConfirm: () =>
          openPicker({
            title: t('Move everything to'),
            sections: others,
            selectedId: null,
            hasSearch: true,
            onSelect: target =>
              run(() => deleteCategory(id, target?.id), {
                onDone: () => router.back(),
              }),
          }),
      });
      return;
    }
    confirm({
      title: t('Delete "{{name}}"?', { name: deletedName }),
      action: t('Delete'),
      isDestructive: true,
      onConfirm: () =>
        run(() => deleteCategory(id), { onDone: () => router.back() }),
    });
  }

  return (
    <>
      <FormHeader
        title={category ? t('Category') : t('New category')}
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
            ref={category ? undefined : focusOnceSettled}
          />
        </Section>
        <Section>
          <Row
            title={t('Group')}
            value={groups.find(({ id }) => id === groupId)?.name}
            hasChevron
            onPress={() =>
              openPicker({
                title: t('Group'),
                sections: [{ id: 'groups', options: sameKind }],
                selectedId: groupId,
                isRequired: true,
                onSelect: chosen => chosen && setGroupId(chosen.id),
              })
            }
          />
          {category && (
            <SwitchRow
              title={t('Hidden')}
              subtitle={t('Keeps its transactions, but not on the budget')}
              value={isHidden}
              onChange={setIsHidden}
            />
          )}
        </Section>
        {category && (
          <Section>
            <Row
              title={t('Delete category')}
              isDestructive
              onPress={() => void startDelete(category)}
            />
          </Section>
        )}
      </ScreenScrollView>
    </>
  );
}
