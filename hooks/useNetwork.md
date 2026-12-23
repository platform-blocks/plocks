# useNetwork

Read whether the device is online and, where the platform reports it, the connection type.

## Metadata

- Import: `import { useNetwork } from '@plocks/ui';`
- Since: 0.5.0
- Tags: network, online, offline, connection
- Docs: https://plocks.dev/hooks/useNetwork
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useNetwork/useNetwork.ts

## Definition

```ts
export interface NetworkStatus {
  /** `false` when the platform reports there is no connection. */
  online: boolean;
  /**
   * The connection type, when the platform reports one. Web: the Network
   * Information API's `effectiveType` (`'slow-2g'`, `'2g'`, `'3g'`, `'4g'`;
   * Chromium only). Native: NetInfo's `type` (`'wifi'`, `'cellular'`,
   * `'ethernet'`, `'none'`, ...).
   */
  type?: string;
}

export function useNetwork(): NetworkStatus;
```

## Examples

### Connection status

Go offline to see the status change. On iOS and Android this needs `@react-native-community/netinfo` installed in the app; without it the hook always reports online.

```tsx
import { Badge, Row, Text, useNetwork } from '@plocks/ui';

export function Demo() {
  const { online, type } = useNetwork();

  return (
    <Row gap="sm" align="center">
      <Badge c={online ? 'success' : 'error'}>{online ? 'Online' : 'Offline'}</Badge>
      {type ? <Text size="sm" c="muted">{type}</Text> : null}
    </Row>
  );
}
```
