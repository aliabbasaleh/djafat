import { useLocalSearchParams } from 'expo-router';
import { LegalScreen } from '../../components/LegalScreen';
import { otherDoc } from '../../lib/legal';

/**
 * The same two texts from « Profil » (SPEC-053-02 R4), among the signed-in screens: an offer that
 * arrives while they are read still covers them and rings.
 */
export default function SignedInLegalScreen() {
  const params = useLocalSearchParams<{ doc?: string }>();
  const doc = params.doc === 'privacy' ? 'privacy' : 'terms';
  return (
    // `key`: the other text starts at its top.
    <LegalScreen
      key={doc}
      doc={doc}
      home="/home"
      otherHref={{ pathname: '/legal', params: { doc: otherDoc(doc) } }}
    />
  );
}
