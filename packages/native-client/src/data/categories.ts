import { send } from '@actual-app/core/native';

export type EditableCategory = {
  id: string;
  name: string;
  groupId: string;
  isIncome: boolean;
  isHidden: boolean;
};

export type EditableGroup = {
  id: string;
  name: string;
  isIncome: boolean;
  isHidden: boolean;
  categories: EditableCategory[];
};

/** All of them, hidden ones too. */
export async function loadCategoryGroups(): Promise<EditableGroup[]> {
  const { grouped } = await send('get-categories');
  return grouped.map(group => ({
    id: group.id,
    name: group.name,
    isIncome: Boolean(group.is_income),
    isHidden: Boolean(group.hidden),
    categories: (group.categories ?? []).map(category => ({
      id: category.id,
      name: category.name,
      groupId: group.id,
      isIncome: Boolean(group.is_income),
      isHidden: Boolean(category.hidden),
    })),
  }));
}

type CategoryChanges = Pick<EditableCategory, 'name' | 'groupId' | 'isHidden'>;

export async function saveCategory(
  category: EditableCategory | null,
  { name, groupId, isHidden }: CategoryChanges,
  isIncome: boolean,
) {
  if (!category) {
    await send('category-create', { name, groupId, isIncome });
    return;
  }
  await send('category-update', {
    id: category.id,
    name,
    group: category.groupId,
    hidden: isHidden,
  });
  if (groupId !== category.groupId) {
    await send('category-move', { id: category.id, groupId, targetId: null });
  }
}

/** Whether something would be lost if it was deleted without a successor. */
export function isCategoryUsed(id: string) {
  return send('must-category-transfer', { id });
}

export async function deleteCategory(id: string, transferId?: string) {
  await send('category-delete', { id, transferId });
}

export async function saveGroup(
  group: EditableGroup | null,
  { name, isHidden }: Pick<EditableGroup, 'name' | 'isHidden'>,
) {
  if (!group) {
    await send('category-group-create', { name });
    return;
  }
  await send('category-group-update', {
    id: group.id,
    name,
    is_income: group.isIncome,
    hidden: isHidden,
  });
}

export async function deleteGroup(id: string, transferId?: string) {
  await send('category-group-delete', { id, transferId });
}
