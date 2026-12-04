import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { tokens } from '@djafat/tokens';
import { checkContrastPairs, contrastRatio, formatContrast } from '@djafat/tokens/scan';
import { BrandLogo, Container, Heading, ICON_NAMES, Icon, Text, cx } from '@djafat/ui';
import { Button, Input } from '@/components/ui-client';
import { icon, logo } from '@/components/brand';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Galerie — DJAFAT',
  robots: { index: false, follow: false },
};

const ACCENTS = 'é è ê ë à â ç ô û ù ï î œ « » ’ É È À Ç Œ';
const HEX = /^#[0-9a-f]{6}$/i;

/** Every `#RRGGBB` colour token, with its dotted path. */
function colourTokens(): Array<{ readonly path: string; readonly value: string }> {
  const out: Array<{ path: string; value: string }> = [];
  const walk = (node: Record<string, unknown>, path: string): void => {
    for (const [key, value] of Object.entries(node)) {
      const at = `${path}.${key}`;
      if (typeof value === 'string' && HEX.test(value)) out.push({ path: at, value });
      else if (value !== null && typeof value === 'object')
        walk(value as Record<string, unknown>, at);
    }
  };
  walk(tokens.color as unknown as Record<string, unknown>, 'color');
  return out;
}

/**
 * The design system on one page (FEAT-025, SPEC-025-05): colours with their
 * contrast, type scale, icons, buttons, fields and the logo, using the real
 * components and tokens. Development only: `next.config.mjs` makes `*.dev.tsx`
 * a route in development only, so a production build has no such page (404);
 * the `notFound()` below is a second guard. Nothing on the site links here.
 */
export default function GaleriePage() {
  if (process.env.NODE_ENV === 'production') notFound();
  const canvas = tokens.color.bg.canvas;
  return (
    <Container as="main" className={cx(styles['main'])}>
      <Heading level={1}>Galerie</Heading>
      <Text tone="secondary">
        Les jetons et les composants réels de l’interface (FEAT-025). Visible en développement
        seulement.
      </Text>

      <section className={styles['section']} aria-labelledby="galerie-couleurs">
        <h2 id="galerie-couleurs">Couleurs</h2>
        <ul className={styles['swatches']}>
          {colourTokens().map(({ path, value }) => (
            <li key={path} className={styles['swatch']}>
              <span className={styles['chip']} style={{ background: value }} aria-hidden="true" />
              <span className={styles['swatchName']}>{path}</span>
              <span>{value}</span>
              <span className={styles['muted']}>
                blanc {formatContrast(contrastRatio(value, '#FFFFFF'))} · fond{' '}
                {formatContrast(contrastRatio(value, canvas))}
              </span>
            </li>
          ))}
        </ul>
        <table className={styles['pairs']}>
          <caption>Paires vérifiées par le test de contraste</caption>
          <thead>
            <tr>
              <th scope="col">Couleur</th>
              <th scope="col">Sur</th>
              <th scope="col">Contraste</th>
              <th scope="col">Seuil</th>
            </tr>
          </thead>
          <tbody>
            {checkContrastPairs().map(({ pair, ratio, ok }) => (
              <tr key={`${pair.fg}|${pair.bg}`}>
                <td>{pair.fg}</td>
                <td>{pair.bg}</td>
                <td>{formatContrast(ratio)}</td>
                <td>{ok ? `≥ ${pair.min}` : `sous ${pair.min}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={styles['section']} aria-labelledby="galerie-texte">
        <h2 id="galerie-texte">Texte</h2>
        {Object.entries(tokens.type.size).map(([name, size]) => (
          <p key={name} style={{ fontSize: `${size}px`, margin: 0 }}>
            {name} · {size} px — Vos restaurants préférés, livrés à N’Djamena
          </p>
        ))}
        <p className={styles['sample']}>{ACCENTS}</p>
        <p className={styles['sample']}>1 111 · 8 888 · 7 500 FCFA · 12:45 · 482913</p>
      </section>

      <section className={styles['section']} aria-labelledby="galerie-icones">
        <h2 id="galerie-icones">Icônes</h2>
        <ul className={styles['icons']}>
          {ICON_NAMES.map((name) => (
            <li key={name} className={styles['iconCell']}>
              <span className={styles['iconRow']}>
                <Icon name={name} size={16} />
                <Icon name={name} size={20} />
                <Icon name={name} size={24} />
              </span>
              <span className={styles['muted']}>{name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles['section']} aria-labelledby="galerie-boutons">
        <h2 id="galerie-boutons">Boutons</h2>
        {(['primary', 'secondary', 'ghost', 'danger'] as const).map((variant) => (
          <div key={variant} className={styles['row']}>
            <Button variant={variant}>Commander · 8 500 FCFA</Button>
            <Button variant={variant} disabled>
              Désactivé
            </Button>
            <Button variant={variant} loading>
              En cours
            </Button>
          </div>
        ))}
      </section>

      <section className={styles['section']} aria-labelledby="galerie-champs">
        <h2 id="galerie-champs">Champs</h2>
        <div className={styles['fields']}>
          <Input label="E-mail" placeholder="vous@gmail.com" />
          <div className={styles['focusDemo']}>
            <Input label="E-mail (contour de focus affiché)" defaultValue="moussa@example.com" />
          </div>
          <Input label="E-mail" defaultValue="abakar@" error="Adresse e-mail invalide." />
          <Input label="E-mail" defaultValue="awa@example.com" disabled />
        </div>
      </section>

      <section className={styles['section']} aria-labelledby="galerie-logo">
        <h2 id="galerie-logo">Logo et icône</h2>
        <div className={styles['brand']}>
          {[24, 26, 28, 32, 40].map((height) => (
            <figure key={height} className={styles['figure']}>
              <BrandLogo src={logo} height={height} />
              <figcaption className={styles['muted']}>{height} px</figcaption>
            </figure>
          ))}
          {[16, 28, 48].map((size) => (
            <figure key={`icon-${size}`} className={styles['figure']}>
              <Image src={icon} alt="Icône DJAFAT" width={size} height={size} />
              <figcaption className={styles['muted']}>icône {size} px</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </Container>
  );
}
