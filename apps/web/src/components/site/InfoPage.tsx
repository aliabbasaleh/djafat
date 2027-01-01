import { Children, type ReactNode } from 'react';
import { Container, Heading, Stack, Text, cx } from '@djafat/ui';
import styles from './InfoPage.module.css';

/** One part of an information page: a title and its text. */
export interface InfoSection {
  /** Its address in the page (« /conditions#remboursements »): kept when the title changes. */
  readonly id: string;
  readonly title: string;
  readonly body: ReactNode;
}

/** What a text that binds DJAFAT and its users shows before its articles. */
export interface LegalFrame {
  /** « 1er janvier 2027 »: the version a person accepts. To change with the text. */
  readonly version: string;
  /** The text in a few lines, for who reads only that. */
  readonly essentials: readonly string[];
}

/**
 * French spacing: « : ; ? ! » never start a line, a quote mark never stands alone at its end. The
 * texts on both sides of a `{' '}` are joined first: « voir « », then a link.
 */
function typeset(children: ReactNode): ReactNode {
  const parts: ReactNode[] = [];
  for (const child of Children.toArray(children)) {
    const last = parts.at(-1);
    if (typeof child === 'string' && typeof last === 'string')
      parts[parts.length - 1] = last + child;
    else parts.push(child);
  }
  return parts.map((part) =>
    typeof part === 'string'
      ? part.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0')
      : part,
  );
}

export function Para({ children }: { readonly children: ReactNode }) {
  return <Text>{typeset(children)}</Text>;
}

/** A list; `ordered` for steps to follow in their order. */
export function Points({
  items,
  ordered = false,
}: {
  readonly items: readonly ReactNode[];
  readonly ordered?: boolean;
}) {
  const List = ordered ? 'ol' : 'ul';
  return (
    <List className={cx(styles['points'])}>
      {items.map((item, index) => (
        <li key={index}>{typeset(item)}</li>
      ))}
    </List>
  );
}

/** « **Par mobile money.** Vous envoyez… »: what a point is about, then its text. */
export function Point({ lead, children }: { readonly lead: string; readonly children: ReactNode }) {
  return (
    <>
      <strong>{typeset(lead)}</strong> {typeset(children)}
    </>
  );
}

/**
 * The site's information pages: « Conditions d’utilisation », « Confidentialité », « À propos » and
 * « Contact » (SPEC-031-03 R3). Long texts read on a phone: short paragraphs, an address for each
 * part, and for the two legal ones (`legal`) the version, what matters in a few lines, a table of
 * contents and numbered articles. The numbers come from the order: an article added or moved leaves
 * no wrong number behind, so the texts name an article by its title, never by its number.
 */
export function InfoPage({
  title,
  intro,
  legal,
  sections,
}: {
  readonly title: string;
  readonly intro: string;
  readonly legal?: LegalFrame;
  readonly sections: readonly InfoSection[];
}) {
  return (
    <Container as="main" maxWidth={720} className={cx(styles['page'])}>
      <Stack gap="lg">
        <Stack gap="sm">
          <Heading level={1}>{title}</Heading>
          <Para>{intro}</Para>
          {legal && (
            <Text size="small" tone="secondary">
              Version du {legal.version}
            </Text>
          )}
        </Stack>

        {legal && (
          <>
            {/* To remove once DJAFAT has approved the text (docs/PLAN-DE-SUIVI.md, F-03 and A-08). */}
            <p className={cx(styles['draft'])}>
              Texte provisoire, à valider par DJAFAT avant l’ouverture du service.
            </p>
            <section className={cx(styles['essentials'])}>
              <Stack gap="sm">
                <Heading level={2}>L’essentiel</Heading>
                <Points items={legal.essentials} />
                <Text size="small" tone="secondary">
                  Ce résumé aide à la lecture. Seul le texte complet, plus bas, fait foi.
                </Text>
              </Stack>
            </section>
            <details className={cx(styles['contents'])}>
              <summary>Sommaire</summary>
              <nav aria-label="Sommaire">
                <ol>
                  {sections.map((section) => (
                    <li key={section.id}>
                      <a href={`#${section.id}`}>{typeset(section.title)}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            </details>
          </>
        )}

        {sections.map((section, index) => (
          <section key={section.id} id={section.id} className={cx(styles['section'])}>
            <Stack gap="sm">
              <Heading level={2}>
                {typeset(legal ? `${index + 1}. ${section.title}` : section.title)}
              </Heading>
              {section.body}
            </Stack>
          </section>
        ))}
      </Stack>
    </Container>
  );
}
