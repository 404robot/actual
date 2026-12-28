import { useDraft } from '#transactions/DraftContext';
import { PickerScreen } from '#transactions/PickerScreen';

export default function CategoryPicker() {
  const { draft, choices, change } = useDraft();
  return (
    <PickerScreen
      hasSearch
      sections={choices.categoryGroups.map(group => ({
        id: group.id,
        title: group.name,
        options: group.categories,
      }))}
      selectedId={draft.categoryId}
      onSelect={category => change({ categoryId: category?.id ?? null })}
    />
  );
}
