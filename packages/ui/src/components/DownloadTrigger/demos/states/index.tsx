import { Button, DownloadTrigger, Flex, Text } from '@plocks/ui';

const failingExport = async (): Promise<string> => {
  throw new Error('The report is not ready yet.');
};

export function Demo() {
  return (
    <DownloadTrigger data={failingExport} fileName="report.json" mimeType="application/json">
      {({ download, loading, error }) => (
        <Flex direction="column" align="flex-start" gap="xs">
          <Button variant="outline" loading={loading} onPress={download}>
            Download report
          </Button>
          {error ? <Text size="sm" c="error">{error.message}</Text> : null}
        </Flex>
      )}
    </DownloadTrigger>
  );
}
