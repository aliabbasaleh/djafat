import type { Metadata } from 'next';
import { Facts, PageLink as Link, Para, Topic, Topics } from '@djafat/ui';
import { InfoPage } from '@/components/site/InfoPage';

export const metadata: Metadata = {
  title: 'Accessibilité — DJAFAT',
  description: 'Ce que le site fait pour que chacun puisse commander, et ses limites connues.',
};

/**
 * « Accessibilité » (FEAT-053, SPEC-053-01 R6), in the order of the W3C's guide for such a statement:
 * the commitment and the standard aimed at, what works, the known limits, how it is checked, whom to
 * tell. An aim, never a conformance: nobody has measured one (docs/10 §10.4 aims at WCAG 2.2 AA).
 */
export default function AccessibilitePage() {
  return (
    <InfoPage
      path="/accessibilite"
      lede="Commander un repas doit être possible pour tout le monde."
    >
      <Topics>
        <Topic icon="circle-check" title="Notre objectif" level={2} wide>
          <Para>
            Nous construisons le site pour atteindre les règles internationales WCAG 2.2, niveau AA.
            Aucun organisme extérieur ne l’a encore contrôlé : cette page dit donc ce qui marche, et
            ce qui ne marche pas encore.
          </Para>
        </Topic>

        <Topic icon="smartphone" title="Ce que vous pouvez faire aujourd’hui" level={2} wide>
          <Facts
            items={[
              {
                name: 'Au clavier',
                text: 'Tout atteindre, dans l’ordre de l’écran, avec un contour qui montre où vous êtes.',
              },
              {
                name: 'Avec un lecteur d’écran',
                text: 'Entendre le nom de chaque champ et de chaque bouton, et les erreurs d’un formulaire.',
              },
              {
                name: 'Avec une vue fatiguée',
                text: 'Agrandir le texte sans faire défiler de côté. Les couleurs sont contrastées, et ne sont jamais seules à dire quelque chose.',
              },
              {
                name: 'Sans animation',
                text: 'Le site bouge moins si votre appareil est réglé ainsi.',
              },
            ]}
          />
        </Topic>

        <Topic icon="info" title="Les limites que nous connaissons" level={2} wide>
          <Facts
            items={[
              {
                name: 'La carte de suivi',
                text: 'Elle ne se lit pas avec un lecteur d’écran. L’étape de la commande et le temps d’arrivée estimé sont écrits à côté.',
              },
              {
                name: 'Les photos des plats',
                text: 'Elles n’ont pas de description. Le nom du plat et le texte du restaurant les remplacent.',
              },
              {
                name: 'La note vocale',
                text: 'Elle n’a pas de version écrite. Le champ des indications, juste à côté, dit la même chose avec des mots.',
              },
            ]}
          />
        </Topic>

        <Topic icon="clipboard-check" title="Comment nous vérifions" level={2}>
          <Para>
            Nous contrôlons nous-mêmes chaque page dans Chrome, du petit téléphone au grand écran,
            et des essais automatiques repassent à chaque version. Il nous manque l’avis de
            personnes qui utilisent une aide technique tous les jours.
          </Para>
        </Topic>
        <Topic icon="message-circle" title="Une page vous bloque ?" level={2}>
          <Para>
            <Link href="/contact">Dites-le-nous</Link>, avec le nom de la page, votre appareil et
            l’aide que vous utilisez. Si vous ne pouvez pas finir une commande, nous la prenons avec
            vous.
          </Para>
        </Topic>
      </Topics>
    </InfoPage>
  );
}
