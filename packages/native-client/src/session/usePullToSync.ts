import { useState } from 'react';

import { sync } from './actions';

/** For the scroll view of a screen: pulling it down syncs. */
export function usePullToSync() {
  const [isRefreshing, setIsRefreshing] = useState(false);

  async function refresh() {
    setIsRefreshing(true);
    await sync();
    setIsRefreshing(false);
  }

  return { isRefreshing, onRefresh: () => void refresh() };
}
