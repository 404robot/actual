import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** Lines buttons below a form up with its sections. */
export function FormButton({ children }: { children: ReactNode }) {
  return <View style={styles.container}>{children}</View>;
}

const styles = StyleSheet.create({
  container: { marginHorizontal: 16, marginBottom: 20, gap: 12 },
});
