import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from './Text';
import { useTheme } from './theme';

type SectionProps = {
  title?: string;
  /** Next to the title, at the end of the line. */
  detail?: ReactNode;
  footer?: string;
  children: ReactNode;
};

/** An inset grouped list section: rows on a card with lines in between. */
export function Section({ title, detail, footer, children }: SectionProps) {
  const theme = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={styles.section}>
      {title != null && (
        <View style={styles.header}>
          <Text
            variant="footnote"
            color="textSecondary"
            accessibilityRole="header"
            style={styles.title}
          >
            {title}
          </Text>
          {detail}
        </View>
      )}
      <View style={[styles.card, { backgroundColor: theme.card }]}>
        {rows.map((row, index) => (
          <Fragment key={row.key}>
            {index > 0 && (
              <View
                style={[styles.separator, { backgroundColor: theme.separator }]}
              />
            )}
            {row}
          </Fragment>
        ))}
      </View>
      {footer != null && (
        <Text variant="footnote" color="textSecondary" style={styles.footer}>
          {footer}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginHorizontal: 16, marginBottom: 28 },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 7,
  },
  title: { flex: 1, fontWeight: '600' },
  card: { borderRadius: 24, borderCurve: 'continuous', overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, marginHorizontal: 16 },
  footer: { paddingHorizontal: 16, paddingTop: 7 },
});
