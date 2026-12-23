import { Calendar } from '@plocks/dates';

export function Demo() {
  return <Calendar defaultDate={new Date(2026, 1, 1)} consistentWeeks={false} />;
}
