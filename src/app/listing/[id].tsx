import { useLocalSearchParams } from 'expo-router';

import { useAuth } from '@/components/auth/auth-provider';
import { ListingDetailView } from '@/components/listing/listing-detail-view';
import { LiveListing } from '@/components/listing/live-listing';
import { currentUserId, getCreator, getListing } from '@/data/mock';

export default function ListingDetailScreen() {
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const listingId = typeof id === 'string' ? id : '';

  if (session) {
    return <LiveListing id={listingId} />;
  }

  const listing = getListing(listingId);
  return (
    <ListingDetailView
      listing={listing}
      creator={listing ? getCreator(listing) : undefined}
      isCurrentUser={listing?.creatorId === currentUserId}
    />
  );
}
