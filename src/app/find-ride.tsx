import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { Screen } from '@/components/layout/screen';
import { PlaceForm, type Route } from '@/components/post/place-form';
import { Header } from '@/components/ui';
import { HOME_BASE, samePlace } from '@/lib/search';
import { saveRecent } from '@/lib/recents';
import { validateRoute } from '@/lib/validation';

/** One question. Day, seats and the rest are narrowed on the results, where you can see the effect. */
export default function FindRideScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ origin?: string; destination?: string }>();
  const [route, setRoute] = useState<Route>({
    origin: params.origin || HOME_BASE,
    destination: params.destination ?? '',
  });
  const [error, setError] = useState<string>();

  const search = (next: Route) => {
    const errors = validateRoute(next.origin, next.destination);
    const same = samePlace(next.origin, next.destination) ? 'Those are the same place' : undefined;
    const problem = errors.origin ?? errors.destination ?? same;
    setError(problem);
    if (problem) return;
    void saveRecent(next.destination.trim());
    router.push({
      pathname: '/search-results',
      params: { origin: next.origin.trim(), destination: next.destination.trim() },
    });
  };

  return (
    <Screen header={<Header title="Where to?" icon="close" />}>
      <PlaceForm
        value={route}
        onChange={(next) => {
          setRoute(next);
          setError(undefined);
        }}
        onDone={search}
        error={error}
        autoFocus
      />
    </Screen>
  );
}
