import { useAuth } from '@/components/auth/auth-provider';
import { api } from '@/lib/api';
import type { ListingRecord } from '@/types/domain';

const flip = (row: ListingRecord): ListingRecord => ({
  ...row,
  viewerInterested: !row.viewerInterested,
  interestCount: Math.max(0, row.interestCount + (row.viewerInterested ? -1 : 1)),
});

/** Marks interest at once and puts it back if the server says no. */
export function useInterest(update: (change: (row: ListingRecord) => ListingRecord) => void) {
  const { profile } = useAuth();
  return (target: ListingRecord) => {
    if (!profile) return;
    const { id } = target.listing;
    const toggle = () => update((row) => (row.listing.id === id ? flip(row) : row));
    toggle();
    api().toggleInterest(id, !target.viewerInterested, profile.id).catch(toggle);
  };
}
