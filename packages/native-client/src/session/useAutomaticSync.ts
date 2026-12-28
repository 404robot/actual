import { useEffect } from 'react';
import { AppState } from 'react-native';

import { addNetworkStateListener } from 'expo-network';

import { checkSignIn, sync } from './actions';
import { getSession } from './session';

/**
 * Syncs when the app comes to the front, when it goes away (so changes made
 * just before do not stay behind) and when the connection comes back.
 * Everything in between is synced by the engine itself after each change.
 */
export function useAutomaticSync() {
  useEffect(() => {
    const appState = AppState.addEventListener('change', state => {
      if (state !== 'inactive' && getSession().status === 'ready') {
        void sync();
      }
    });

    let wasOnline = true;
    const network = addNetworkStateListener(state => {
      const isOnline = state.isInternetReachable ?? state.isConnected ?? true;
      if (isOnline && !wasOnline && getSession().status === 'ready') {
        void checkSignIn().then(sync);
      }
      wasOnline = isOnline;
    });

    return () => {
      appState.remove();
      network.remove();
    };
  }, []);
}
