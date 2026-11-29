import { useRouter } from 'expo-router';

import { ComingSoon } from '@/components/dev/coming-soon';

export default function ExploreScreen() {
  const router = useRouter();

  return (
    <ComingSoon
      title="Explore"
      batch="Batch B"
      description="Search results, match reasons, filters and listing detail will live here."
      icon="compass-outline"
      showBack={false}
      actionLabel="Try Find a ride"
      onAction={() => router.push('/find-ride')}
    />
  );
}
