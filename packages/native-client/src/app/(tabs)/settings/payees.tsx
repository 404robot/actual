import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';

import { Stack, useRouter } from 'expo-router';

import { deletePayees, loadPayees, loadUnusedPayees } from '#data/payees';
import { SCHEDULE_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { GlassScreen, useScrollInsets } from '#navigation/GlassScreen';
import { simplify } from '#transactions/PickerScreen';
import { EmptyState } from '#ui/EmptyState';
import { Icon } from '#ui/Icon';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Spinner } from '#ui/Spinner';
import { useTheme } from '#ui/theme';
import { useConfirm } from '#ui/useConfirm';
import { useTask } from '#ui/useTask';

export default function PayeesScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const confirm = useConfirm();
  const { run } = useTask();
  const { contentContainerStyle, ...insets } = useScrollInsets();
  const [search, setSearch] = useState('');
  const payees = useEngineData('payees', loadPayees, { tables: ['payees'] });
  const unused = useEngineData('unused-payees', loadUnusedPayees, {
    tables: SCHEDULE_TABLES,
  });
  const deleteLabel =
    unused?.length === 1
      ? t('Delete 1 unused payee')
      : t('Delete {{amount}} unused payees', { amount: unused?.length });
  const found = payees?.filter(({ name }) =>
    simplify(name).includes(simplify(search)),
  );

  return (
    <>
      <Stack.Screen
        options={{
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
        }}
      />
      <GlassScreen>
        <FlatList
          {...insets}
          contentContainerStyle={contentContainerStyle}
          style={{ flex: 1, backgroundColor: theme.groupedBackground }}
          data={found}
          keyExtractor={({ id }) => id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={
            unused != null && unused.length > 0 && search === '' ? (
              <Section
                footer={t('No transaction, schedule or rule uses them.')}
              >
                <Row
                  title={deleteLabel}
                  isDestructive
                  onPress={() =>
                    confirm({
                      title: deleteLabel,
                      action: t('Delete'),
                      isDestructive: true,
                      onConfirm: () => run(() => deletePayees(unused)),
                    })
                  }
                />
              </Section>
            ) : undefined
          }
          ListEmptyComponent={
            payees == null ? (
              <Spinner />
            ) : (
              <EmptyState
                symbol={search ? 'search' : 'payees'}
                title={search ? t('Nothing found') : t('No payees yet')}
              />
            )
          }
          renderItem={({ item, index }) => (
            <View
              style={[
                styles.row,
                { backgroundColor: theme.card },
                index === 0 && styles.first,
                index === found!.length - 1 && styles.last,
              ]}
            >
              <Row
                title={item.name}
                value={
                  item.isFavorite ? (
                    <Icon name="favorite" size={16} color={theme.accent} />
                  ) : undefined
                }
                accessibilityLabel={
                  item.isFavorite
                    ? t('{{name}}, favorite', { name: item.name })
                    : item.name
                }
                hasChevron
                onPress={() =>
                  router.push({
                    pathname: '/edit-payee',
                    params: { payeeId: item.id },
                  })
                }
              />
            </View>
          )}
        />
      </GlassScreen>
    </>
  );
}

const RADIUS = 24;

const styles = StyleSheet.create({
  row: { marginHorizontal: 16, borderCurve: 'continuous', overflow: 'hidden' },
  first: { borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS },
  last: { borderBottomLeftRadius: RADIUS, borderBottomRightRadius: RADIUS },
});
