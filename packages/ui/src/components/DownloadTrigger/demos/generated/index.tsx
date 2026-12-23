import { Button, DownloadTrigger } from '@plocks/ui';

const ROWS = [
  ['Region', 'Orders'],
  ['North', '128'],
  ['South', '94'],
];

const buildCsv = async () => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  return ROWS.map((row) => row.join(',')).join('\n');
};

export function Demo() {
  return (
    <DownloadTrigger data={buildCsv} fileName="orders.csv" mimeType="text/csv">
      {({ download, loading }) => (
        <Button variant="outline" loading={loading} onPress={download}>
          Export CSV
        </Button>
      )}
    </DownloadTrigger>
  );
}
