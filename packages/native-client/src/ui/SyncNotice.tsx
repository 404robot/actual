import { useSession } from '#session/session';
import { useSyncStatus } from '#session/useSyncStatus';

import { Row } from './Row';
import { Section } from './Section';

/** Only there when changes don't reach the server. */
export function SyncNotice() {
  const { sync } = useSession();
  const { symbol, title, message, solve } = useSyncStatus();
  if (
    sync.type !== 'offline' &&
    sync.type !== 'signed-out' &&
    sync.type !== 'error'
  ) {
    return null;
  }
  return (
    <Section>
      <Row
        symbol={symbol}
        title={title}
        subtitle={message}
        onPress={solve}
        hasChevron={solve != null}
      />
    </Section>
  );
}
