import { useLocalSearchParams } from 'expo-router';
import ComponentDetailScreen from '../../screens/ComponentDetailScreen';

/** Prerender a static page for every documented chart. */
export async function generateStaticParams(): Promise<{ chartName: string }[]> {
  return [];
}

export default function ChartDetailPage() {
  const { chartName } = useLocalSearchParams<{ chartName: string }>();
  return <ComponentDetailScreen component={chartName} />;
}
