import { Alert, Block } from '@plocks/ui';

export function Demo() {
  return (
    <Block gap="sm">
      <Alert size="sm" severity="info" title="Small">
        Compact density for toolbars and dense forms.
      </Alert>
      <Alert size="md" severity="info" title="Medium">
        The default density.
      </Alert>
      <Alert size="lg" severity="info" title="Large">
        Roomier padding, text and icon for page-level messages.
      </Alert>
    </Block>
  );
}
