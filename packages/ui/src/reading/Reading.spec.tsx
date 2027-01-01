import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { Facts, LegalText, Para, Points, ReadingPage, Topic, Topics, typeset } from './Reading.js';

/** FEAT-053 (SPEC-053-01 R3): the texts to read, for the site and the restaurant console. */
describe('Reading', () => {
  it('typeset — la ponctuation française tient à son mot, même autour d’un lien ou dans un fragment', () => {
    render(
      <p data-testid="text">
        {typeset(
          <>
            Lisez « <a href="/a">ceci</a> » ; puis : voilà !
          </>,
        )}
      </p>,
    );
    expect(screen.getByTestId('text').textContent).toBe(
      'Lisez «\u00a0ceci\u00a0»\u00a0; puis\u00a0: voilà\u00a0!',
    );
  });

  it('LegalText — un titre, une version, des articles numérotés dans l’ordre, chacun avec son ancre', () => {
    const { container } = render(
      <LegalText
        title="Conditions"
        lede="Ce qui engage."
        version="1er janvier 2027"
        articles={[
          { id: 'un', title: 'Premier', rule: 'La règle.', body: <Para>Le détail.</Para> },
          { id: 'deux', title: 'Second', rule: 'L’autre règle.' },
        ]}
        closing="Une question ?"
      />,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Conditions');
    expect(screen.getByText('Version du 1er janvier 2027')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      '1 Premier',
      '2 Second',
    ]);
    const contents = screen.getByRole('navigation', { name: 'Sommaire', hidden: true });
    expect(contents.closest('details')).not.toHaveAttribute('open');
    const links = within(contents).getAllByRole('link', { hidden: true });
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['#un', '#deux']);
    expect(container.querySelector('#deux')).toHaveTextContent('L’autre règle.');
  });

  it('ReadingPage — un titre, une phrase, puis son contenu ; rien à côté', () => {
    render(
      <ReadingPage title="Contact" lede="Une personne vous répond.">
        <p>Le texte.</p>
      </ReadingPage>,
    );
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: 'Contact' })).toBeInTheDocument();
    expect(within(main).getByText('Le texte.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { hidden: true })).toBeNull();
    expect(screen.queryByRole('complementary', { hidden: true })).toBeNull();
  });

  it('Facts et Points — des listes : un nom, son texte, puis ce qui le précise', () => {
    render(
      <>
        <Facts
          items={[
            { name: 'Compte', text: 'Votre nom.', details: [{ label: 'Durée', text: 'Ouvert.' }] },
          ]}
        />
        <Points items={['Un', 'Deux']} ordered />
      </>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Compte' })).toBeInTheDocument();
    expect(screen.getByText('Durée').tagName).toBe('DT');
    expect(screen.getByText('Deux').closest('ol')).not.toBeNull();
  });

  it('Topics — des cartes nommées par leur titre, leurs boutons à une adresse ; sans bouton, pas de place vide', () => {
    const { container } = render(
      <Topics>
        <Topic icon="phone" title="Appeler" id="tel" actions={<a href="tel:+23530000000">30</a>}>
          <Para>Le plus rapide.</Para>
        </Topic>
        <Topic icon="users" title="L’équipe" level={2}>
          <Para>À N’Djamena.</Para>
        </Topic>
      </Topics>,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('heading', { level: 3, name: 'Appeler' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'L’équipe' })).toBeInTheDocument();
    expect(container.querySelector('#tel a')).toHaveAttribute('href', 'tel:+23530000000');
    expect(screen.getAllByRole('listitem')[1]!.querySelector('div')).toBeNull();
  });
});
