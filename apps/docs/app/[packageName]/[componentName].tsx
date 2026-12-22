import { useLocalSearchParams } from 'expo-router';
import ComponentDetailScreen from '../../screens/ComponentDetailScreen';
import { componentMatchesPackage } from '../../utils/componentRoute';

export async function generateStaticParams(): Promise<{ packageName: string; componentName: string }[]> {
  return [];
}

export default function PackageComponentDetailPage() {
  const { packageName, componentName } = useLocalSearchParams<{
    packageName: string;
    componentName: string;
  }>();

  return <ComponentDetailScreen component={componentMatchesPackage(componentName, packageName) ? componentName : undefined} />;
}
