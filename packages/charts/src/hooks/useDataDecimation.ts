import { useMemo } from 'react';
import type { ChartDataPoint } from '../types';
import { decimate } from '../utils/decimate';

/** Sample a series with LTTB; zero disables sampling, endpoints and gaps survive. */
export function useDataDecimation<T extends ChartDataPoint>(data: T[], threshold = 1000): T[] {
  return useMemo(() => decimate(data, threshold), [data, threshold]);
}
