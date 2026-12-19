'use client';

import { useEffect, useRef, useState } from 'react';
import type { OrderTracking } from '@djafat/sdk';
import type * as Leaflet from 'leaflet';
import { tokens } from '@djafat/tokens';
import { Icon, cx } from '@djafat/ui';
import type { IconName } from '@djafat/tokens/icons';
import 'leaflet/dist/leaflet.css';
import { api } from '@/lib/api';
import { iconSvg } from '@/lib/icon-svg';
import { COURIER_RIDER_SVG } from './courier-rider-icon';
import styles from './LiveMap.module.css';

/**
 * Live delivery map (asked by the user: "see the courier on his motorbike,
 * like Deliveroo"): restaurant, home, and the courier gliding between the
 * positions the courier app reports. Polls the tracking route every 3 s while
 * mounted; OpenStreetMap tiles, attribution kept as required.
 *
 * FEAT-042 (SPEC-042-01 point 5): the restaurant and the home are the kit's drawn icons in a
 * round marker, and the estimate starts with the courier's icon; Leaflet stays a separate
 * `import()`, so the page's step never waits for the map (SC08).
 */
const POLL_MS = 3000;
const SPEED_KMH = 20; // average motorbike speed in N'Djamena traffic, for the ETA only

function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 +
    Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function LiveMap({ orderId }: { orderId: string }) {
  const box = useRef<HTMLDivElement | null>(null);
  const [tracking, setTracking] = useState<OrderTracking | null>(null);
  const mapRef = useRef<{
    map: Leaflet.Map;
    courier: Leaflet.Marker | null;
    L: typeof Leaflet;
  } | null>(null);

  // poll the position
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const t = await api.orders.tracking(orderId);
        if (!stop) setTracking(t);
      } catch {
        /* keep the last known state */
      }
    };
    void tick();
    const id = window.setInterval(() => void tick(), POLL_MS);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [orderId]);

  // create the map once the restaurant and home are known
  useEffect(() => {
    if (!box.current || mapRef.current || !tracking?.restaurant || !tracking.dropoff) return;
    let cancelled = false;
    void import('leaflet').then((L) => {
      if (cancelled || !box.current || !tracking.restaurant || !tracking.dropoff) return;
      const map = L.map(box.current, { zoomControl: false, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap',
      }).addTo(map);
      const pin = (name: IconName) =>
        L.divIcon({
          className: cx(styles['pin']),
          html: iconSvg(name, 20),
          iconSize: [38, 38],
          iconAnchor: [19, 19],
        });
      const r = [tracking.restaurant.lat, tracking.restaurant.lng] as [number, number];
      const d = [tracking.dropoff.lat, tracking.dropoff.lng] as [number, number];
      // Leaflet writes a text tooltip as HTML: the restaurant's name (typed by its owner) goes in
      // as text (FEAT-042 review #2).
      const label = (text: string): HTMLElement => {
        const span = document.createElement('span');
        span.textContent = text;
        return span;
      };
      L.marker(r, { icon: pin('store') })
        .addTo(map)
        .bindTooltip(label(tracking.restaurant.name));
      L.marker(d, { icon: pin('house') })
        .addTo(map)
        .bindTooltip(label('Chez vous'));
      L.polyline([r, d], {
        color: tokens.color.brand.primary,
        weight: 4,
        dashArray: '8 8',
        opacity: 0.8,
      }).addTo(map);
      map.fitBounds(L.latLngBounds([r, d]).pad(0.35));
      mapRef.current = { map, courier: null, L };
    });
    return () => {
      cancelled = true;
    };
  }, [tracking]);

  // move the courier
  useEffect(() => {
    const m = mapRef.current;
    if (!m || !tracking) return;
    if (tracking.courier) {
      const pos = [tracking.courier.lat, tracking.courier.lng] as [number, number];
      if (!m.courier) {
        m.courier = m.L.marker(pos, {
          icon: m.L.divIcon({
            className: cx(styles['courier']),
            html: `<div class="${styles['rider'] ?? ''}">${COURIER_RIDER_SVG}</div>`,
            iconSize: [56, 49],
            iconAnchor: [28, 44],
          }),
          zIndexOffset: 1000,
        }).addTo(m.map);
      } else {
        const before = m.courier.getLatLng();
        m.courier.setLatLng(pos); // CSS transition makes it glide
        // face the direction of travel: the drawing faces east, flip it going west
        const rider = m.courier.getElement()?.querySelector('div');
        if (rider && Math.abs(pos[1] - before.lng) > 1e-6) {
          rider.style.transform = pos[1] < before.lng ? 'scaleX(-1)' : 'scaleX(1)';
        }
      }
    } else if (m.courier) {
      m.courier.remove();
      m.courier = null;
    }
  });

  useEffect(
    () => () => {
      mapRef.current?.map.remove();
      mapRef.current = null;
    },
    [],
  );

  const eta =
    tracking?.courier && tracking.dropoff
      ? Math.max(1, Math.round((km(tracking.courier, tracking.dropoff) / SPEED_KMH) * 60))
      : null;

  return (
    <section className={cx(styles['wrap'])} aria-label="Carte de la livraison">
      <div ref={box} className={cx(styles['map'])} />
      <p className={cx(styles['eta'])}>
        {tracking?.courier ? (
          <>
            <Icon name="motorbike" />
            {`Le livreur arrive dans environ ${eta} min`}
          </>
        ) : (
          'La position du livreur apparaîtra dès qu’il prendra votre commande.'
        )}
      </p>
    </section>
  );
}
