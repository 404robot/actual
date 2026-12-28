import { Trans, useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { Stack, useRouter } from 'expo-router';

import { loadCategoryGroups } from '#data/categories';
import type { EditableGroup } from '#data/categories';
import { CATEGORY_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { headerItems } from '#navigation/header-items';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Spinner } from '#ui/Spinner';
import { Text } from '#ui/Text';

export default function CategoriesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const groups = useEngineData('category-groups', loadCategoryGroups, {
    tables: CATEGORY_TABLES,
  });
  return (
    <>
      <Stack.Screen
        options={headerItems({
          right: [
            {
              label: t('New group'),
              symbol: 'add',
              onPress: () => router.push('/edit-group'),
            },
          ],
        })}
      />
      <ScreenScrollView>
        {groups == null && <Spinner />}
        {groups?.map(group => (
          <GroupSection key={group.id} group={group} />
        ))}
      </ScreenScrollView>
    </>
  );
}

function GroupSection({ group }: { group: EditableGroup }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Section
      title={
        group.isHidden
          ? t('{{name}} (hidden)', { name: group.name })
          : group.name
      }
      detail={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Edit group {{name}}', { name: group.name })}
          hitSlop={14}
          onPress={() =>
            router.push({
              pathname: '/edit-group',
              params: { groupId: group.id },
            })
          }
        >
          <Text variant="footnote" color="accent">
            <Trans>Edit group</Trans>
          </Text>
        </Pressable>
      }
    >
      {group.categories.map(category => (
        <Row
          key={category.id}
          title={category.name}
          value={category.isHidden ? t('Hidden') : undefined}
          isDimmed={category.isHidden || group.isHidden}
          hasChevron
          onPress={() =>
            router.push({
              pathname: '/edit-category',
              params: { categoryId: category.id },
            })
          }
        />
      ))}
      <Row
        symbol="add"
        title={t('Add category')}
        isAction
        onPress={() =>
          router.push({
            pathname: '/edit-category',
            params: { groupId: group.id },
          })
        }
      />
    </Section>
  );
}
