import type { GlassScreenProps } from './glass-screen-props';

/** The system does everything on iOS. */
export function GlassScreen({ children }: GlassScreenProps) {
  return children;
}

/**
 * For the scroll view of a screen, which has to be the first view in it: the
 * system then keeps the content clear of the bars and collapses large titles.
 */
export function useScrollInsets() {
  return {
    contentInsetAdjustmentBehavior: 'automatic',
    contentContainerStyle: { paddingTop: 12, paddingBottom: 24 },
  } as const;
}
