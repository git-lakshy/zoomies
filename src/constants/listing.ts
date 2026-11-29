import type {
  JoinRequestStatus,
  ListingStatus,
  ListingType,
  TransportPreference,
  TransportType,
  VerificationStatus,
} from '@/types/domain';
import type { IconName, Tone } from '@/types/ui';

interface Meta {
  label: string;
  shortLabel: string;
  tone: Tone;
  icon: IconName;
}

export const listingTypeMeta: Record<ListingType, Meta> = {
  OFFER: {
    label: 'Ride offer',
    shortLabel: 'Offer',
    tone: 'success',
    icon: 'car-sport-outline',
  },
  LOOKING: {
    label: 'Looking for a ride',
    shortLabel: 'Looking',
    tone: 'info',
    icon: 'people-outline',
  },
};

export const listingStatusMeta: Record<ListingStatus, Meta> = {
  OPEN: { label: 'Open', shortLabel: 'Open', tone: 'success', icon: 'checkmark-circle-outline' },
  FULL: { label: 'Full', shortLabel: 'Full', tone: 'accent', icon: 'people' },
  CLOSED: { label: 'Closed', shortLabel: 'Closed', tone: 'neutral', icon: 'lock-closed-outline' },
  CANCELLED: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    tone: 'danger',
    icon: 'close-circle-outline',
  },
  COMPLETED: {
    label: 'Completed',
    shortLabel: 'Completed',
    tone: 'info',
    icon: 'flag-outline',
  },
};

export const joinRequestStatusMeta: Record<JoinRequestStatus, Meta> = {
  PENDING: { label: 'Pending', shortLabel: 'Pending', tone: 'warning', icon: 'time-outline' },
  APPROVED: {
    label: 'Approved',
    shortLabel: 'Approved',
    tone: 'success',
    icon: 'checkmark-circle-outline',
  },
  REJECTED: {
    label: 'Declined',
    shortLabel: 'Declined',
    tone: 'danger',
    icon: 'close-circle-outline',
  },
  CANCELLED: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    tone: 'neutral',
    icon: 'remove-circle-outline',
  },
};

export const verificationMeta: Record<VerificationStatus, Meta> = {
  VERIFIED: {
    label: 'Verified',
    shortLabel: 'Verified',
    tone: 'success',
    icon: 'shield-checkmark',
  },
  PENDING: {
    label: 'Verification pending',
    shortLabel: 'Pending',
    tone: 'warning',
    icon: 'time-outline',
  },
  UNVERIFIED: {
    label: 'Not verified',
    shortLabel: 'Unverified',
    tone: 'neutral',
    icon: 'shield-outline',
  },
  REJECTED: {
    label: 'Not approved',
    shortLabel: 'Rejected',
    tone: 'danger',
    icon: 'shield-outline',
  },
};

export const transportTypeMeta: Record<TransportType, { label: string; icon: IconName }> = {
  PERSONAL_VEHICLE: { label: 'Personal vehicle', icon: 'car-outline' },
  SHARED_CAB: { label: 'Shared cab', icon: 'car-sport-outline' },
};

export const transportPreferenceMeta: Record<
  TransportPreference,
  { label: string; icon: IconName }
> = {
  PERSONAL_VEHICLE: { label: 'Personal vehicle', icon: 'car-outline' },
  SHARED_CAB: { label: 'Shared cab', icon: 'car-sport-outline' },
  EITHER: { label: 'Either works', icon: 'swap-horizontal-outline' },
};
