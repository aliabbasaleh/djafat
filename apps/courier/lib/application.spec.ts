import { describe, expect, it } from 'vitest';
import { ApiClientError, type CourierApplication } from '@djafat/sdk';
import {
  ITEM_LABELS,
  vehicleChangeDropsPhotos,
  applicationBanner,
  applicationErrorMessage,
  canSubmit,
  fileProgress,
  itemState,
  photosOfItem,
  VEHICLE_ICONS,
} from './application';

// FEAT-022 — docs/features/FEAT-022-inscription-par-type-de-compte (SPEC-022-06, FEAT-022-VIS05).

function application(over: Partial<CourierApplication> = {}): CourierApplication {
  return {
    status: 'to_complete',
    vehicle: 'moto',
    items: [
      { item: 'face', done: true },
      { item: 'id_card', done: false },
      { item: 'driving_licence', done: false },
      { item: 'vehicle_papers', done: false },
      { item: 'mobile_money', done: false },
      { item: 'emergency_contact', done: false },
    ],
    photos: [
      { kind: 'face', uploaded: true },
      { kind: 'id_card', uploaded: false },
      { kind: 'driving_licence', uploaded: false },
      { kind: 'vehicle_registration', uploaded: false },
      { kind: 'insurance', uploaded: false },
      { kind: 'plate', uploaded: false },
    ],
    mobileMoney: null,
    // FEAT-022 part 3 (SPEC-022-07 R6): no change waiting.
    pendingChanges: [],
    emergencyContact: null,
    rejectionReason: null,
    submittedAt: null,
    ...over,
  };
}

describe('SPEC-022-06 — « Avant votre première course »', () => {
  // SPEC-022-06-SC05
  // v5 (FEAT-033): the tick and the circle are drawn icons, no longer emoji.
  it('SPEC-022-06-SC05 — the six items of VIS05 in order, « Fait » and its tick for the face, sending disabled', () => {
    const shown = application();
    expect(shown.items.map((i) => ITEM_LABELS[i.item].title)).toEqual([
      'Photo de votre visage',
      'Pièce d’identité (CNI ou passeport)',
      'Permis de conduire',
      'Papiers du véhicule',
      'Numéro Mobile Money pour vos gains',
      'Contact en cas d’urgence',
    ]);
    expect(ITEM_LABELS.driving_licence.note).toBe('moto, voiture');
    expect(ITEM_LABELS.vehicle_papers.note).toBe('carte grise, assurance, plaque');
    expect(itemState(shown.items[0]!.done)).toEqual({ icon: 'circle-check', words: 'Fait' });
    expect(itemState(shown.items[1]!.done)).toEqual({ icon: 'circle', words: 'À faire' });
    expect(canSubmit(shown)).toBe(false);
  });

  it('SPEC-033-07-SC02 — la moto par son icône ; « Fait » avec la coche, « À faire » avec le cercle', () => {
    const shown = application();
    expect(VEHICLE_ICONS[shown.vehicle!]).toBe('motorbike');
    expect(VEHICLE_ICONS).toEqual({
      moto: 'motorbike',
      voiture: 'car',
      velo: 'bike',
      a_pied: 'footprints',
    });
    expect(itemState(true)).toEqual({ icon: 'circle-check', words: 'Fait' });
    expect(itemState(false)).toEqual({ icon: 'circle', words: 'À faire' });
    // SPEC-022-06 v5 R6: the file in review says it in words, beside the drawn hourglass
    expect(applicationBanner(application({ status: 'pending_review' }))).toEqual({
      tone: 'info',
      text: 'Dossier en vérification : vous recevrez un e-mail dès que DJAFAT l’aura vérifié.',
      icon: 'hourglass',
    });
  });

  it('SPEC-022-06 R4 — sending is possible once everything is filled, never while checked', () => {
    const filled = application({ items: application().items.map((i) => ({ ...i, done: true })) });
    expect(canSubmit(filled)).toBe(true);
    expect(canSubmit({ ...filled, status: 'rejected' })).toBe(true);
    expect(canSubmit({ ...filled, status: 'pending_review' })).toBe(false);
    // no vehicle: no list to fill, nothing to send (review of FEAT-022 parts 1-2, note 23)
    expect(canSubmit({ ...filled, vehicle: null, items: [] })).toBe(false);
  });

  it('the vehicle papers item gathers its three photos', () => {
    expect(photosOfItem(application(), 'vehicle_papers').map((p) => p.kind)).toEqual([
      'vehicle_registration',
      'insurance',
      'plate',
    ]);
  });

  it('SPEC-022-06 R6 — checked: « vous recevrez un e-mail »; refused: the reason, then correct and send again', () => {
    expect(applicationBanner(application({ status: 'pending_review' })).text).toContain(
      'vous recevrez un e-mail',
    );
    const refused = applicationBanner(
      application({ status: 'rejected', rejectionReason: 'La photo du permis est floue.' }),
    );
    expect(refused).toEqual({
      tone: 'danger',
      text: 'Dossier refusé — motif : « La photo du permis est floue. » Corrigez, puis renvoyez-le.',
    });
  });

  it('a refused photo or field says why, in the courier’s words', () => {
    expect(
      applicationErrorMessage(
        new ApiClientError({ status: 413, code: 'FILE_TOO_LARGE', message: 'x' }),
      ),
    ).toContain('5 Mo');
    expect(
      applicationErrorMessage(
        new ApiClientError({
          status: 422,
          code: 'VALIDATION_ERROR',
          message: 'x',
          details: [
            {
              path: 'emergencyContact.phone',
              message: 'Le contact d’urgence doit avoir un autre numéro que le vôtre.',
            },
          ],
        }),
      ),
    ).toBe('Le contact d’urgence doit avoir un autre numéro que le vôtre.');
  });
});

describe('SPEC-022-06 R3 — switching to a bicycle or on foot', () => {
  it('asks first when the licence or a vehicle paper was already sent; not otherwise', () => {
    const withLicence = application({
      photos: application().photos.map((p) =>
        p.kind === 'driving_licence' ? { ...p, uploaded: true } : p,
      ),
    });
    expect(vehicleChangeDropsPhotos(withLicence, 'velo')).toBe(true);
    expect(vehicleChangeDropsPhotos(withLicence, 'a_pied')).toBe(true);
    expect(vehicleChangeDropsPhotos(withLicence, 'voiture')).toBe(false);
    // only the face and the ID sent: nothing to lose
    expect(vehicleChangeDropsPhotos(application(), 'velo')).toBe(false);
  });
});

describe('SPEC-052-05 R3 — l’avancement du dossier, en mots et en barre', () => {
  const items = (...done: boolean[]) =>
    ({
      items: done.map((d, i) => ({
        item: (['face', 'id_card', 'mobile_money'] as const)[i],
        done: d,
      })),
    }) as Parameters<typeof fileProgress>[0];

  it('SPEC-052-05-SC06 — « 0 élément prêt sur 3 », « 1 élément prêt », « 2 éléments prêts »', () => {
    expect(fileProgress(items(false, false, false))).toEqual({
      fraction: 0,
      text: '0 élément prêt sur 3',
    });
    expect(fileProgress(items(true, false, false)).text).toBe('1 élément prêt sur 3');
    expect(fileProgress(items(true, true, false)).text).toBe('2 éléments prêts sur 3');
    expect(fileProgress(items(true, true, true))).toEqual({
      fraction: 1,
      text: '3 éléments prêts sur 3',
    });
  });

  it('SPEC-052-05-SC06 — aucun élément : une barre vide, jamais une division par zéro', () => {
    expect(fileProgress({ items: [] }).fraction).toBe(0);
  });
});
