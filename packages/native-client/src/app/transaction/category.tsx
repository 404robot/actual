import { useLocalSearchParams } from 'expo-router';

import { useDraft } from '#transactions/DraftContext';
import { PickerScreen } from '#transactions/PickerScreen';

export default function CategoryPicker() {
  const { draft, choices, change, changeSplit } = useDraft();
  // Set when the category is for one part of a split transaction
  const { splitId } = useLocalSearchParams<{ splitId?: string }>();
  const split = draft.splits.find(({ id }) => id === splitId);
  return (
    <PickerScreen
      hasSearch
      sections={choices.categoryGroups.map(group => ({
        id: group.id,
        title: group.name,
        options: group.categories,
      }))}
      selectedId={split ? split.categoryId : draft.categoryId}
      onSelect={category => {
        const categoryId = category?.id ?? null;
        if (split) {
          changeSplit(split.id, { categoryId });
        } else {
          change({ categoryId });
        }
      }}
    />
  );
}
