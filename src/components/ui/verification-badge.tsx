import { verificationMeta } from '@/constants/listing';
import type { VerificationStatus } from '@/types/domain';

import { Badge } from './badge';

export interface VerificationBadgeProps {
  status: VerificationStatus;
  size?: 'sm' | 'md';
}

export function VerificationBadge({ status, size = 'sm' }: VerificationBadgeProps) {
  const meta = verificationMeta[status];
  return <Badge label={meta.label} tone={meta.tone} icon={meta.icon} size={size} />;
}
