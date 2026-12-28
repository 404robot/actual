import { createContext } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

export type BlurTarget = RefObject<ComponentRef<typeof View> | null>;

type GlassTabBar = { setBlurTarget: (target: BlurTarget) => void };

/** Only there on screens that have the tab bar. */
export const GlassTabBarContext = createContext<GlassTabBar | null>(null);

export const TAB_BAR_HEIGHT = 64;
export const TAB_BAR_MARGIN = 12;
export const TAB_BAR_SPACE = TAB_BAR_HEIGHT + TAB_BAR_MARGIN;
