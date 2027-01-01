import { LegalScreen } from '../../components/LegalScreen';

/** « /privacy » (SPEC-053-02 R1): what DJAFAT knows of a courier, read without an account. */
export default function PrivacyScreen() {
  return <LegalScreen doc="privacy" home="/login" otherHref="/terms" />;
}
