import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack, useRouter } from 'expo-router';

import { headerItems } from '#navigation/header-items';
import { getPickerRequest } from '#navigation/picker';
import { PickerScreen } from '#transactions/PickerScreen';

/** Opened with `openPicker`. */
export default function ChooseScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [request] = useState(getPickerRequest);
  return (
    <>
      <Stack.Screen
        options={{
          title: request?.title ?? '',
          ...headerItems({
            left: [
              {
                label: t('Cancel'),
                symbol: 'close',
                onPress: () => router.back(),
              },
            ],
          }),
        }}
      />
      {request && <PickerScreen {...request} />}
    </>
  );
}
