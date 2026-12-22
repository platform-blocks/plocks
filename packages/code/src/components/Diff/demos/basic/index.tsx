import { Diff } from '@plocks/code';

export function Demo() {
  return (
    <Diff
      previousValue={'Hello Ada\nGood morning\n'}
      currentValue={'Hello Ada\nGood evening\n'}
      granularity="word"
    />
  );
}
