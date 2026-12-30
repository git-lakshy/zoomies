import { LegalReader } from '@/components/legal/legal-reader';
import { PRIVACY } from '@/constants/legal';

export default function PrivacyPolicyScreen() {
  return <LegalReader page={PRIVACY} />;
}
