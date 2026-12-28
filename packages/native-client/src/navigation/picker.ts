import { router } from 'expo-router';

import type { PickerScreenProps } from '#transactions/PickerScreen';

export type PickerRequest = PickerScreenProps & { title: string };

let latestRequest: PickerRequest | null = null;

/** Shows a list to choose from on top of the current screen. */
export function openPicker(request: PickerRequest) {
  latestRequest = request;
  router.push('/choose');
}

export function getPickerRequest() {
  return latestRequest;
}
