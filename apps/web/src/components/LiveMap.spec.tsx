// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LiveMap } from './LiveMap';

/** FEAT-042 (SPEC-042-01-SC07): the map's markers are drawn, the estimate carries an icon. */

const fake = vi.hoisted(() => ({ tracking: vi.fn() }));
vi.mock('@/lib/api', () => ({ api: { orders: { tracking: fake.tracking } } }));

/** Leaflet replaced by a recorder of the markers' pictures (the map itself is not under test). */
const leaflet = vi.hoisted(() => {
  const pictures: string[] = [];
  const tooltips: unknown[] = [];
  const layer = (): Record<string, unknown> => ({
    addTo: () => layer(),
    bindTooltip: (content: unknown) => {
      tooltips.push(content);
      return layer();
    },
    setLatLng: () => undefined,
    getLatLng: () => ({ lat: 0, lng: 0 }),
    getElement: () => null,
    remove: () => undefined,
  });
  const module = {
    map: () => ({ fitBounds: () => undefined, remove: () => undefined }),
    tileLayer: () => layer(),
    divIcon: (options: { html: string }) => {
      pictures.push(options.html);
      return options;
    },
    marker: () => layer(),
    polyline: () => layer(),
    latLngBounds: () => ({ pad: () => ({}) }),
  };
  return { pictures, tooltips, module };
});
vi.mock('leaflet', () => ({ ...leaflet.module, default: leaflet.module }));

describe('LiveMap — la carte de la livraison (FEAT-042)', () => {
  it('revue FEAT-042 n° 2 — le nom du restaurant est du texte dans la bulle, jamais du HTML', async () => {
    leaflet.tooltips.length = 0;
    const name = 'Chez <img src=x onerror="alert(1)">Fatimé';
    fake.tracking.mockResolvedValue({
      restaurant: { name, lat: 12.136, lng: 15.057 },
      dropoff: { label: 'Domicile', lat: 12.14, lng: 15.063 },
      courier: null,
      deliveryStatus: 'assigned',
      deliveryId: 'd-1',
    });
    render(<LiveMap orderId="o-1" />);
    await waitFor(() => expect(leaflet.tooltips.length).toBeGreaterThanOrEqual(2));
    for (const content of leaflet.tooltips) {
      expect(content).toBeInstanceOf(HTMLElement);
      expect((content as HTMLElement).querySelector('*')).toBeNull();
    }
    expect((leaflet.tooltips[0] as HTMLElement).textContent).toBe(name);
    expect((leaflet.tooltips[1] as HTMLElement).textContent).toBe('Chez vous');
  });

  it('SPEC-042-01-SC07 — repères dessinés, estimation précédée d’une icône cachée', async () => {
    fake.tracking.mockResolvedValue({
      restaurant: { name: 'Chez Fatimé', lat: 12.136, lng: 15.057 },
      dropoff: { label: 'Domicile', lat: 12.14, lng: 15.063 },
      courier: { lat: 12.138, lng: 15.06, heading: null, at: null },
      deliveryStatus: 'on_the_way',
      deliveryId: 'd-1',
    });
    render(<LiveMap orderId="o-1" />);
    const eta = await screen.findByText(/Le livreur arrive dans environ \d+ min/);
    expect(eta.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(eta.textContent).not.toMatch(/\p{Extended_Pictographic}/u);

    await waitFor(() => expect(leaflet.pictures.length).toBeGreaterThanOrEqual(2));
    for (const picture of leaflet.pictures) {
      expect(picture).toContain('<svg');
      expect(picture).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});
