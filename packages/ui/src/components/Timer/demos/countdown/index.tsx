import { Timer } from '@plocks/ui';

export function Demo() {
  return <Timer countdown startMs={90_000} autoStart size={48} fw="700" />;
}
