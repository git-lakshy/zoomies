import { useLocalSearchParams } from 'expo-router';

import { ResultsView } from '@/components/find-ride/results-view';
import { parseSearchQuery } from '@/lib/search';

export default function SearchResultsScreen() {
  const params = useLocalSearchParams();
  const query = parseSearchQuery(params as Record<string, string | string[] | undefined>);

  return <ResultsView query={query} />;
}
