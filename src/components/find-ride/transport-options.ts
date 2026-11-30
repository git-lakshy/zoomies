import type { OptionGroupOption } from '@/components/ui';
import { TRANSPORT_FILTER_OPTIONS, type TransportFilter } from '@/lib/search';
import type { IconName } from '@/types/ui';

const TRANSPORT_ICONS: Record<TransportFilter, IconName> = {
  ANY: 'swap-horizontal-outline',
  PERSONAL_VEHICLE: 'car-outline',
  SHARED_CAB: 'car-sport-outline',
};

/** Shared chip options for the search form and the results filter. */
export const TRANSPORT_OPTIONS: OptionGroupOption<TransportFilter>[] = TRANSPORT_FILTER_OPTIONS.map(
  (option) => ({
    ...option,
    icon: TRANSPORT_ICONS[option.value],
  }),
);
