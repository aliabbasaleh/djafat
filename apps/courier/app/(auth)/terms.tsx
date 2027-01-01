import { LegalScreen } from '../../components/LegalScreen';

/** « /terms » (SPEC-053-02 R1): the couriers' terms, read without an account. */
export default function TermsScreen() {
  return <LegalScreen doc="terms" home="/login" otherHref="/privacy" />;
}
