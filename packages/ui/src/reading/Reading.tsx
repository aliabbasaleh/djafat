import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { Container } from '../foundations/Container.js';
import { Icon, type IconName } from '../icons/Icon.js';
import { cx } from '../utils/cx.js';
import styles from './Reading.module.css';

/**
 * FEAT-053 (SPEC-053-01 R3, SPEC-053-02): the texts to read — the customer site's information pages
 * and the restaurant console's two. Plain elements without state, so they are read before the scripts
 * arrive. The courier app draws the same layout natively (`apps/courier/components/LegalScreen.tsx`).
 */

/**
 * French spacing: « : ; ? ! » never start a line, a quote mark never stands alone at its end. The
 * texts on both sides of a `{' '}` are joined first: « voir « », then a link.
 */
export function typeset(children: ReactNode): ReactNode {
  const parts: ReactNode[] = [];
  const read = (nodes: ReactNode) => {
    for (const child of Children.toArray(nodes)) {
      const last = parts.at(-1);
      if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment)
        read(child.props.children);
      else if (typeof child === 'string' && typeof last === 'string')
        parts[parts.length - 1] = last + child;
      else parts.push(child);
    }
  };
  read(children);
  return parts.map((part, index) => (
    <Fragment key={index}>
      {typeof part === 'string'
        ? part.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0')
        : part}
    </Fragment>
  ));
}

export function Para({ children }: { readonly children: ReactNode }) {
  return <p className={styles['para']}>{typeset(children)}</p>;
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
    <List className={styles['points']}>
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

export interface Fact {
  readonly name: string;
  readonly text?: ReactNode;
  readonly details?: ReadonlyArray<{ readonly label: string; readonly text: ReactNode }>;
}

/**
 * What is compared line by line: the kinds of data, the moments of a cancellation. A list and its
 * definitions rather than a table: nothing to scroll sideways on a phone.
 */
export function Facts({ items }: { readonly items: readonly Fact[] }) {
  return (
    <ul className={styles['facts']}>
      {items.map((item) => (
        <li key={item.name} className={styles['fact']}>
          <h3 className={styles['factName']}>{typeset(item.name)}</h3>
          <div className={styles['factBody']}>
            {item.text && <p className={styles['para']}>{typeset(item.text)}</p>}
            {item.details && (
              <dl className={styles['details']}>
                {item.details.map((detail) => (
                  <div key={detail.label}>
                    <dt>{detail.label}</dt>
                    <dd>{typeset(detail.text)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The top of a card: an orange disc — a drawn icon (decoration) or an article's number — and its title. */
function CardTitle({
  level,
  mark,
  children,
}: {
  readonly level: 2 | 3;
  readonly mark: ReactNode;
  readonly children: ReactNode;
}) {
  const Title = `h${level}` as const;
  return (
    <Title className={styles['cardTitle']}>
      <span className={styles['mark']}>{mark}</span> <span>{typeset(children)}</span>
    </Title>
  );
}

/** Cards one under the other, then side by side where the page has room: by two, or by three. */
export function Topics({
  columns = 2,
  children,
}: {
  readonly columns?: 2 | 3;
  readonly children: ReactNode;
}) {
  return (
    <div className={styles['topicsRoom']}>
      <ul className={cx(styles['topics'], styles[`by${columns}`])}>{children}</ul>
    </div>
  );
}

/**
 * One card: a title, a few words, and what stands at its bottom (`actions`), level with its
 * neighbours' — the buttons that go with the words. `wide`: a whole row, for a text to read.
 */
export function Topic({
  icon,
  title,
  level = 3,
  wide = false,
  children,
  actions,
  id,
}: {
  readonly icon: IconName;
  readonly title: string;
  /** The title's level in the page. */
  readonly level?: 2 | 3;
  readonly wide?: boolean;
  readonly children?: ReactNode;
  readonly actions?: ReactNode;
  /** Where the buttons are, for a link to them. */
  readonly id?: string;
}) {
  return (
    <li className={cx(styles['card'], wide && styles['wide'])}>
      <CardTitle level={level} mark={<Icon name={icon} />}>
        {title}
      </CardTitle>
      {children}
      {actions && (
        <div id={id} className={styles['cardActions']}>
          {actions}
        </div>
      )}
    </li>
  );
}

/** The width of a page to read: its title and its cards, in one column in the middle. */
const PAGE_WIDTH = 920;

/**
 * The one layout of the pages to read: the page's name, what it is for in a sentence, then white
 * cards. Nothing beside them: the page's footer leads to the others.
 */
export function ReadingPage({
  title,
  lede,
  note,
  children,
}: {
  readonly title: string;
  readonly lede: string;
  /** The version of a text. */
  readonly note?: string;
  readonly children: ReactNode;
}) {
  return (
    <main>
      <header className={styles['intro']}>
        <Container maxWidth={PAGE_WIDTH}>
          <h1 className={styles['title']}>{title}</h1>
          <div className={styles['subtitle']}>
            <p className={styles['lede']}>{typeset(lede)}</p>
            {note && <p className={styles['note']}>{note}</p>}
          </div>
        </Container>
      </header>
      <Container maxWidth={PAGE_WIDTH} className={cx(styles['cards'])}>
        {children}
      </Container>
    </main>
  );
}

/** Cards under a title of their own, in a page (« Nos valeurs »). */
export function ReadingSection({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <section className={styles['section']}>
      <h2 className={styles['sectionTitle']}>{typeset(title)}</h2>
      {children}
    </section>
  );
}

export interface LegalArticle {
  /** Its address in the page (« /conditions#reclamation »): kept when the title changes. */
  readonly id: string;
  readonly title: string;
  /** The rule in a sentence, part of the text: who reads only that has read the article. */
  readonly rule: ReactNode;
  readonly body?: ReactNode;
}

/**
 * A text that binds DJAFAT and its reader, one card for each article. The numbers come from the order:
 * an article added or moved leaves no wrong number behind, so the texts name an article by its title,
 * never by its number.
 */
export function LegalText({
  title,
  lede,
  version,
  articles,
  closing,
}: {
  readonly title: string;
  readonly lede: string;
  /** « 1er janvier 2027 »: the version a person accepts. To change with the text. */
  readonly version: string;
  readonly articles: readonly LegalArticle[];
  /** The last line: where to ask about the text. */
  readonly closing?: ReactNode;
}) {
  return (
    <ReadingPage title={title} lede={lede} note={`Version du ${version}`}>
      <details className={styles['contents']}>
        <summary>Sommaire</summary>
        <nav aria-label="Sommaire">
          <ol className={styles['contentsList']}>
            {articles.map((article) => (
              <li key={article.id}>
                <a href={`#${article.id}`}>{typeset(article.title)}</a>
              </li>
            ))}
          </ol>
        </nav>
      </details>
      {articles.map((article, index) => (
        <section key={article.id} id={article.id} className={styles['card']}>
          <CardTitle level={2} mark={index + 1}>
            {article.title}
          </CardTitle>
          <p className={styles['rule']}>{typeset(article.rule)}</p>
          {article.body}
        </section>
      ))}
      {closing && <p className={styles['para']}>{typeset(closing)}</p>}
    </ReadingPage>
  );
}
