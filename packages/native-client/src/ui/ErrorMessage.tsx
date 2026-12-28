import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet } from 'react-native';

import { Text } from './Text';

export function ErrorMessage({ message }: { message: string | null }) {
  // iOS has no live regions
  useEffect(() => {
    if (message) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [message]);

  return (
    message && (
      <Text variant="subheadline" color="negative" style={styles.message}>
        {message}
      </Text>
    )
  );
}

const styles = StyleSheet.create({
  message: { marginHorizontal: 32, marginBottom: 20 },
});
