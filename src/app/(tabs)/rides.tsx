import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useLiveReload } from '@/components/alerts/alerts-provider';
import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { TripCard } from '@/components/ride/trip-card';
import { Loader } from '@/components/scene/loader';
import { Empty, ErrorNote, Segmented, TabHeader } from '@/components/ui';
import { loadTrips } from '@/lib/pages';
import { useLoad } from '@/lib/use-load';

const views = [
  { value: 'next', label: 'Coming up' },
  { value: 'past', label: 'Past' },
] as const;

export default function RidesScreen() {
  const router = useRouter();
  const { profile, isPreview } = useAuth();
  const [view, setView] = useState<'next' | 'past'>('next');
  const rides = useLoad(`trips ${profile?.id}`, async () => (profile ? loadTrips(profile) : null));
  useLiveReload(rides.reload);
  const past = view === 'past';
  const shown = (rides.data?.trips ?? []).filter((trip) => trip.past === past);
  if (past) shown.reverse();

  return (
    <Screen
      header={<TabHeader title="My rides" sample={isPreview} />}
      refreshing={rides.refreshing}
      onRefresh={rides.refresh}
    >
      <Segmented options={views} value={view} onChange={setView} onPage />
      {rides.error ? <ErrorNote message={rides.error} onRetry={rides.retry} /> : null}
      {rides.loading ? <Loader vehicle="cab" label="Getting your rides" /> : null}
      {shown.map((trip) => (
        <TripCard key={trip.listing.id} trip={trip} />
      ))}
      {!rides.loading && !rides.error && shown.length === 0 ? (
        past ? (
          <Empty
            vehicle="bus"
            title="No past rides"
            message="Once a ride has left, it moves here so you can post it again."
          />
        ) : (
          <Empty
            vehicle="car"
            title="Nothing planned"
            message="Rides you post, seats you ask for and seats you get all show up here."
            action="Find a ride"
            onAction={() => router.push('/find-ride')}
            second="Post a ride"
            onSecond={() => router.push('/offer-ride')}
          />
        )
      ) : null}
    </Screen>
  );
}
