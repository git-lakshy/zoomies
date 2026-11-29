import { useLocalSearchParams } from 'expo-router';

import { ListingDetailView } from '@/components/listing/listing-detail-view';
import { currentUserId, getCreator, getListing } from '@/data/mock';

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const listing = getListing(typeof id === 'string' ? id : '');

  return (
    <ListingDetailView
      listing={listing}
      creator={listing ? getCreator(listing) : undefined}
      isCurrentUser={listing?.creatorId === currentUserId}
    />
  );
}
