import { getNativeHost } from '#platform/server/native-host';

import type * as T from './index';

export const fetch: typeof T.fetch = (input, options) =>
  getNativeHost().fetch(input, options);
