import { useRouter } from 'expo-router';

import { SearchForm } from '@/components/find-ride/search-form';
import { toSearchParams } from '@/lib/search';

export default function FindRideScreen() {
  const router = useRouter();

  return (
    <SearchForm
      onSearch={(query) =>
        router.push({ pathname: '/search-results', params: toSearchParams(query) })
      }
    />
  );
}
