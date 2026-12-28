import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack, useRouter } from 'expo-router';

import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { EmptyState } from '#ui/EmptyState';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { useTheme } from '#ui/theme';

export type Option = {
  id: string;
  name: string;
  /** At the end of the row, such as a balance. */
  detail?: string;
};

export type PickerScreenProps = {
  sections: Array<{ id: string; title?: string; options: Option[] }>;
  selectedId: string | null;
  onSelect: (option: Option | null) => void;
  hasSearch?: boolean;
  /** Offers no way to choose nothing. */
  isRequired?: boolean;
  /** Offers to make what was searched for. */
  onCreate?: (name: string) => void;
};

// Long payee lists are for searching, not for scrolling
const MAX_OPTIONS = 60;

/** A searchable list to choose one thing from; goes back once chosen. */
export function PickerScreen({
  sections,
  selectedId,
  onSelect,
  hasSearch = false,
  isRequired = false,
  onCreate,
}: PickerScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const wanted = simplify(search);

  const found = sections
    .map(section => ({
      ...section,
      options: section.options
        .filter(option => simplify(option.name).includes(wanted))
        .slice(0, MAX_OPTIONS),
    }))
    .filter(section => section.options.length > 0);
  const hasExactMatch = found.some(section =>
    section.options.some(option => simplify(option.name) === wanted),
  );
  const canCreate = onCreate != null && wanted !== '' && !hasExactMatch;

  return (
    <>
      <Stack.Screen
        options={
          hasSearch
            ? {
                headerSearchBarOptions: {
                  placeholder: t('Search'),
                  hideWhenScrolling: false,
                  headerIconColor: theme.accent,
                  textColor: theme.text,
                  hintTextColor: theme.textTertiary,
                  tintColor: theme.accent,
                  onChangeText: event => setSearch(event.nativeEvent.text),
                  onCancelButtonPress: () => setSearch(''),
                  onClose: () => setSearch(''),
                },
              }
            : {}
        }
      />
      <ScreenScrollView>
        {canCreate && (
          <Section>
            <Row
              symbol="add"
              title={t('Create "{{name}}"', { name: search.trim() })}
              isAction
              onPress={() => {
                onCreate(search.trim());
                router.back();
              }}
            />
          </Section>
        )}
        {!isRequired && selectedId != null && wanted === '' && (
          <Section>
            <Row
              title={t('None')}
              isAction
              onPress={() => {
                onSelect(null);
                router.back();
              }}
            />
          </Section>
        )}
        {found.map(section => (
          <Section key={section.id} title={section.title}>
            {section.options.map(option => (
              <Row
                key={option.id}
                title={option.name}
                value={option.detail}
                isSelected={option.id === selectedId}
                onPress={() => {
                  onSelect(option);
                  router.back();
                }}
              />
            ))}
          </Section>
        ))}
        {found.length === 0 && !canCreate && (
          <EmptyState symbol="search" title={t('Nothing found')} />
        )}
      </ScreenScrollView>
    </>
  );
}

export function simplify(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}
