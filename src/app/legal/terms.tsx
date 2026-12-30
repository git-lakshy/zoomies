import { LegalReader } from '@/components/legal/legal-reader';
import { TERMS } from '@/constants/legal';

export default function TermsScreen() {
  return <LegalReader page={TERMS} />;
}
