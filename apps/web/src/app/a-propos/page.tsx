import type { Metadata } from 'next';
import { Para, ReadingSection, Topic, Topics } from '@djafat/ui';
import { InfoPage } from '@/components/site/InfoPage';

export const metadata: Metadata = {
  title: 'À propos — DJAFAT',
  description: 'DJAFAT livre les repas des restaurants de N’Djamena : sa mission, sa vision.',
};

/**
 * « À propos » (FEAT-053, SPEC-053-01 R5): what DJAFAT is, why it exists, its mission, its vision, its
 * values — and only that, as asked. Not the rules of an order (« Conditions ») nor the numbers
 * (« Contact »), and no invitation to work with DJAFAT (SPEC-045-01 R1). The mission, the vision and
 * the values are written from what the service does; DJAFAT still has to confirm them (FEAT-053-Q10).
 */
export default function AProposPage() {
  return (
    <InfoPage
      path="/a-propos"
      lede="DJAFAT livre les repas des restaurants de N’Djamena, même quand la porte n’a pas de numéro."
    >
      <Topics>
        <Topic icon="utensils" title="DJAFAT, c’est quoi ?" level={2} wide>
          <Para>
            Un service de livraison de repas à N’Djamena. Vous choisissez, le restaurant prépare, et
            un livreur vous apporte le repas.
          </Para>
        </Topic>
        <Topic icon="map-pin" title="Pourquoi DJAFAT existe" level={2} wide>
          <Para>
            Ici, on trouve une maison grâce à un repère, plus souvent que par une rue et un numéro.
            Avec DJAFAT, vous donnez votre quartier et un repère, et le livreur arrive à la bonne
            porte.
          </Para>
        </Topic>
        <Topic icon="motorbike" title="Notre mission" level={2}>
          <Para>Apporter les bons plats de la ville à chaque porte, à un prix clair.</Para>
        </Topic>
        <Topic icon="eye" title="Notre vision" level={2}>
          <Para>Qu’au Tchad, se faire livrer soit aussi simple que passer un appel.</Para>
        </Topic>
      </Topics>

      <ReadingSection title="Nos valeurs">
        <Topics>
          <Topic icon="house" title="Proximité">
            <Para>Nous connaissons les repères et les habitudes d’ici.</Para>
          </Topic>
          <Topic icon="shield-check" title="Confiance">
            <Para>Nous contrôlons les papiers des restaurants et des livreurs.</Para>
          </Topic>
          <Topic icon="users" title="Respect">
            <Para>Client, cuisinier, livreur : chacun compte autant.</Para>
          </Topic>
          <Topic icon="smartphone" title="Simplicité">
            <Para>Un petit téléphone et un réseau lent suffisent.</Para>
          </Topic>
        </Topics>
      </ReadingSection>
    </InfoPage>
  );
}
