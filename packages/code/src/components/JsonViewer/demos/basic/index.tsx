import { JsonViewer } from '@plocks/code';

export function Demo() {
  return <JsonViewer value={{ name: 'Plocks', platforms: ['iOS', 'Android', 'web'], enabled: true }} />;
}
