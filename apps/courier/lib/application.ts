import {
  applicationIsEditable,
  courierItemOfDocument,
  vehicleNeedsPapers,
  type CourierDocumentKind,
  type CourierItem,
  type CourierVehicle,
  type MobileMoneyProvider,
} from '@djafat/core';
import { ApiClientError, refusalText, type CourierApplication } from '@djafat/sdk';
import type { IconName } from '@djafat/tokens/icons';

/**
 * FEAT-022 (SPEC-022-06, FEAT-022-VIS05): what « Avant votre première course »
 * shows and allows. Pure — the screen only renders it.
 */

export const ITEM_LABELS: Readonly<Record<CourierItem, { title: string; note?: string }>> = {
  face: { title: 'Photo de votre visage' },
  id_card: { title: 'Pièce d’identité (CNI ou passeport)' },
  driving_licence: { title: 'Permis de conduire', note: 'moto, voiture' },
  vehicle_papers: { title: 'Papiers du véhicule', note: 'carte grise, assurance, plaque' },
  mobile_money: { title: 'Numéro Mobile Money pour vos gains' },
  emergency_contact: { title: 'Contact en cas d’urgence' },
};

export const PHOTO_LABELS: Readonly<Record<CourierDocumentKind, string>> = {
  face: 'Photo de votre visage',
  id_card: 'Pièce d’identité',
  driving_licence: 'Permis de conduire',
  vehicle_registration: 'Carte grise',
  insurance: 'Assurance',
  plate: 'Photo de la plaque',
};

export const VEHICLE_LABELS: Readonly<Record<CourierVehicle, string>> = {
  moto: 'Moto',
  voiture: 'Voiture',
  velo: 'Vélo',
  a_pied: 'À pied',
};

/**
 * The icon beside « Véhicule : … » — decoration only, the label says it in words (FEAT-033,
 * SPEC-033-07 R2: drawn icons, no emoji).
 */
export const VEHICLE_ICONS: Readonly<Record<CourierVehicle, IconName>> = {
  moto: 'motorbike',
  voiture: 'car',
  velo: 'bike',
  a_pied: 'footprints',
};

export const PROVIDER_LABELS: Readonly<Record<MobileMoneyProvider, string>> = {
  airtel: 'Airtel Money',
  moov: 'Moov Money',
};

/** R6: what the courier is told at the top of the screen. */
export function applicationBanner(application: CourierApplication): {
  tone: 'info' | 'warning' | 'danger' | 'success';
  text: string;
  /** SPEC-022-06 v5 R6: the drawn hourglass of a file in review (an emoji until then). */
  icon?: IconName;
} {
  switch (application.status) {
    case 'pending_review':
      return {
        tone: 'info',
        text: 'Dossier en vérification : vous recevrez un e-mail dès que DJAFAT l’aura vérifié.',
        icon: 'hourglass',
      };
    case 'rejected':
      return {
        tone: 'danger',
        text: `Dossier refusé — motif : « ${application.rejectionReason ?? 'voir l’e-mail de DJAFAT'} » Corrigez, puis renvoyez-le.`,
      };
    case 'approved':
      return { tone: 'success', text: 'Dossier validé : vous pouvez passer « En ligne ».' };
    default:
      return {
        tone: 'warning',
        text: 'Envoyez ces éléments à DJAFAT. Une fois votre dossier validé, vous pourrez passer « En ligne ».',
      };
  }
}

export function canEdit(application: CourierApplication): boolean {
  return applicationIsEditable(application.status);
}

/** FEAT-052 (SPEC-052-05 R3): « 3 éléments prêts sur 6 », beside the list. */
export function fileProgress(application: Pick<CourierApplication, 'items'>): {
  readonly fraction: number;
  readonly text: string;
} {
  const total = application.items.length;
  const done = application.items.filter((i) => i.done).length;
  const ready = done > 1 ? 'éléments prêts' : 'élément prêt';
  return { fraction: total === 0 ? 0 : done / total, text: `${done} ${ready} sur ${total}` };
}

/** R4: « Envoyer pour validation » is active only when everything is filled. */
export function canSubmit(application: CourierApplication): boolean {
  return (
    canEdit(application) &&
    application.vehicle !== null &&
    application.items.length > 0 &&
    application.items.every((i) => i.done)
  );
}

/**
 * SPEC-022-06 R3: on a bicycle or on foot, the licence and the vehicle papers are not kept —
 * switching deletes the ones already sent, so the screen asks first (review of FEAT-022, N2).
 */
export function vehicleChangeDropsPhotos(
  application: CourierApplication,
  next: CourierVehicle,
): boolean {
  if (vehicleNeedsPapers(next)) return false;
  return application.photos.some((p) => p.uploaded && p.kind !== 'face' && p.kind !== 'id_card');
}

/** The photos behind one item of the list (the vehicle papers are three). */
export function photosOfItem(
  application: CourierApplication,
  item: CourierItem,
): CourierApplication['photos'] {
  return application.photos.filter((p) => courierItemOfDocument(p.kind) === item);
}

/**
 * « Fait » or « À faire »: every item says its state in words, beside a drawn tick or circle
 * (SPEC-022-06 v5, SPEC-033-07 R2 — they were emoji).
 */
export function itemState(done: boolean): { icon: IconName; words: 'Fait' | 'À faire' } {
  return done ? { icon: 'circle-check', words: 'Fait' } : { icon: 'circle', words: 'À faire' };
}

const UNKNOWN_FAILURE = 'Une erreur est survenue : réessayez.';

/** What a refused change means for the courier, in their words. */
export function applicationErrorMessage(err: unknown): string {
  if (err instanceof ApiClientError) {
    switch (err.code) {
      case 'FILE_TOO_LARGE':
        return 'Photo trop lourde (5 Mo au plus) : reprenez-la, un peu plus loin.';
      case 'UNSUPPORTED_FILE':
        return 'Ce fichier n’est pas une photo JPEG, PNG ou WebP.';
      case 'APPLICATION_LOCKED':
        // The API says why: in review, or validated (vehicle, emergency contact: DJAFAT, Q19).
        return err.message || 'Votre dossier est en vérification : il ne se modifie plus.';
      case 'APPLICATION_INCOMPLETE':
        return 'Il manque encore des éléments à votre dossier.';
      case 'VALIDATION_ERROR':
        return validationMessage(err) ?? 'Vérifiez ce que vous avez saisi.';
      case 'NETWORK':
        return 'Pas de connexion : réessayez dans un instant.';
      default:
        // FEAT-051 (SPEC-051-06): the API's own words when they are French, else the code's.
        return refusalText(err, UNKNOWN_FAILURE);
    }
  }
  return UNKNOWN_FAILURE;
}

function validationMessage(err: ApiClientError): string | null {
  if (!Array.isArray(err.details)) return null;
  const first: unknown = err.details[0];
  return typeof first === 'object' &&
    first !== null &&
    'message' in first &&
    typeof first.message === 'string'
    ? first.message
    : null;
}

/**
 * The photo the camera or the gallery just gave (a `file://`, `blob:` or
 * `data:` address), as the bytes to send (`api.courier.application.uploadPhoto`).
 */
export async function pickedPhoto(uri: string): Promise<Blob> {
  const res = await fetch(uri);
  return res.blob();
}
