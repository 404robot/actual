import { useRouter } from 'expo-router';

/**
 * Closes every sheet. Opening or closing a budget starts the screens anew, and
 * a sheet that stays open across that has nothing below it to go back to, so
 * it is replaced by the home screen.
 */
export function useCloseSheets() {
  const router = useRouter();
  return () => {
    if (router.canDismiss()) {
      router.dismissAll();
    } else {
      router.replace('/');
    }
  };
}
