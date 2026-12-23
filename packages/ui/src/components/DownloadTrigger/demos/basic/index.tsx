import { Button, DownloadTrigger } from '@plocks/ui';

export function Demo() {
  return (
    <DownloadTrigger data="Hello from plocks." fileName="hello.txt">
      {({ download }) => <Button onPress={download}>Download hello.txt</Button>}
    </DownloadTrigger>
  );
}
