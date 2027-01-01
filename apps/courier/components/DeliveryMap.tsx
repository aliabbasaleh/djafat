import { useState } from 'react';
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { IconName } from '@djafat/tokens/icons';
import {
  mapView,
  placeOnMap,
  TILE_SIZE,
  visibleTiles,
  type MapPoint,
  type MapPointKind,
} from '../lib/map';
import { Icon } from './Icon';
import { usePage } from './Page';

/** On a phone, room for the stop's card under it; beside the card, a real map (SPEC-052-05 R3). */
const HEIGHT = { phone: 200, beside: 420 } as const;

/**
 * OpenStreetMap's tile policy asks an app to name itself: a phone sends this; a browser sends its
 * own name and the page's address (FEAT-033-Q16).
 */
const TILE_HEADERS = Platform.OS === 'web' ? undefined : { 'User-Agent': 'DJAFAT-Livreur' };

const MARKER_ICON: Readonly<Record<MapPointKind, IconName | null>> = {
  restaurant: 'store',
  customer: 'house',
  courier: null,
};

/**
 * FEAT-033 (SPEC-033-04 R5): the delivery's map — OpenStreetMap's tiles and the known points,
 * framed to show them all, the stop in progress larger; « Rapprocher » and « Éloigner » change the
 * scale around it. The address is always written beside it: the map is never the only way.
 */
export function DeliveryMap({ points }: { points: readonly MapPoint[] }) {
  const [width, setWidth] = useState(0);
  const [shift, setShift] = useState(0);
  const height = usePage().split ? HEIGHT.beside : HEIGHT.phone;
  const view = mapView(points, width, height, shift);

  return (
    <View style={styles.wrap}>
      <View
        style={[styles.map, { height }]}
        onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Carte : restaurant, client et votre position"
      >
        {view
          ? visibleTiles(view, width, height).map((tile) => (
              <Image
                key={tile.key}
                source={{ uri: tile.url, ...(TILE_HEADERS ? { headers: TILE_HEADERS } : {}) }}
                style={[styles.tile, { left: tile.left, top: tile.top }]}
              />
            ))
          : null}
        {view
          ? [...points]
              // the stop in progress drawn last, on top
              .sort((a, b) => Number(a.current) - Number(b.current))
              .map((point) => {
                const at = placeOnMap(point, view);
                return <Marker key={point.kind} point={point} left={at.left} top={at.top} />;
              })
          : null}
      </View>
      {view ? (
        <View style={styles.zoom}>
          <ZoomButton
            icon="plus"
            label="Rapprocher la carte"
            disabled={!view.canZoomIn}
            onPress={() => setShift((s) => s + 1)}
          />
          <ZoomButton
            icon="minus"
            label="Éloigner la carte"
            disabled={!view.canZoomOut}
            onPress={() => setShift((s) => s - 1)}
          />
        </View>
      ) : null}
      {/* OpenStreetMap's credit, a link to its copyright page (FEAT-033-Q16): a 44 px target
          whose visible part stays small in the corner. */}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="© OpenStreetMap"
        onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright')}
        style={styles.creditTarget}
      >
        <Text style={styles.credit}>© OpenStreetMap</Text>
      </Pressable>
    </View>
  );
}

function Marker({ point, left, top }: { point: MapPoint; left: number; top: number }) {
  const icon = MARKER_ICON[point.kind];
  if (!icon) {
    return <View style={[styles.courier, { left: left - 9, top: top - 9 }]} />;
  }
  const size = point.current ? 40 : 28;
  return (
    <View
      style={[
        styles.marker,
        point.current ? styles.markerCurrent : styles.markerOther,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          left: left - size / 2,
          top: top - size / 2,
        },
      ]}
    >
      <Icon
        name={icon}
        size={point.current ? 20 : 16}
        color={point.current ? tokens.color.brand.onPrimary : tokens.color.text.secondary}
      />
    </View>
  );
}

function ZoomButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: IconName;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.zoomButton,
        disabled && styles.zoomDisabled,
        pressed && styles.zoomPressed,
      ]}
    >
      <Icon name={icon} size={20} color={tokens.color.text.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative' },
  map: {
    overflow: 'hidden',
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    backgroundColor: tokens.color.bg.surfaceAlt,
  },
  tile: { position: 'absolute', width: TILE_SIZE, height: TILE_SIZE },
  marker: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  markerCurrent: {
    backgroundColor: tokens.color.brand.primary,
    borderColor: tokens.color.text.primary,
  },
  markerOther: {
    backgroundColor: tokens.color.bg.surface,
    borderColor: tokens.color.border.strong,
  },
  courier: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
    borderColor: tokens.color.bg.surface,
    backgroundColor: tokens.color.state.info,
  },
  zoom: { position: 'absolute', top: 8, right: 8, gap: 6 },
  zoomButton: {
    width: 44,
    height: 44,
    borderRadius: tokens.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: tokens.color.border.strong,
    backgroundColor: tokens.color.bg.surface,
  },
  zoomDisabled: { opacity: 0.45 },
  zoomPressed: { backgroundColor: tokens.color.bg.surfaceHover },
  creditTarget: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    padding: 6,
  },
  credit: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 12,
    color: tokens.color.text.primary,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
});
