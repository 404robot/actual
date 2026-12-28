import { useTranslation } from 'react-i18next';

import { Stack, useRouter } from 'expo-router';

import { headerItems } from './header-items';

type FormHeaderProps = {
  title: string;
  onSave?: () => void;
  isSaveDisabled?: boolean;
};

/** The bar of a form in a sheet: a button to leave it, and one to save. */
export function FormHeader({
  title,
  onSave,
  isSaveDisabled = false,
}: FormHeaderProps) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Stack.Screen
      options={{
        title,
        ...headerItems({
          left: [
            {
              label: onSave ? t('Cancel') : t('Close'),
              symbol: 'close',
              onPress: () => router.back(),
            },
          ],
          right: onSave && [
            {
              label: t('Save'),
              symbol: 'confirm',
              isPrimary: true,
              isDisabled: isSaveDisabled,
              onPress: onSave,
            },
          ],
        }),
      }}
    />
  );
}
