import type { TextInputInstance } from 'react-native';

// Longer than a sheet takes to slide in
const DELAY_MS = 550;

/**
 * Instead of `autoFocus`, as the `ref` of a text field: iOS scrolls to a field
 * that gets the focus while its sheet still moves, and whatever is above the
 * field would be gone.
 */
export function focusOnceSettled(field: TextInputInstance) {
  const timer = setTimeout(() => field.focus(), DELAY_MS);
  return () => clearTimeout(timer);
}
