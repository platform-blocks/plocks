import { DataList, useOrientation } from '@plocks/ui';

export function Demo() {
  const { orientation, width, height } = useOrientation();

  return (
    <DataList
      labelWidth={110}
      data={[
        { label: 'Orientation', value: orientation },
        { label: 'Width', value: String(Math.round(width)) },
        { label: 'Height', value: String(Math.round(height)) },
      ]}
    />
  );
}
