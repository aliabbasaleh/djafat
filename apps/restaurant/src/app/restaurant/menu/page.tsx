'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ApiClientError,
  type CategoryType,
  type ManagementCategory,
  type ManagementProduct,
} from '@djafat/sdk';
import {
  Badge,
  EmptyState,
  ErrorState,
  Heading,
  Icon,
  Skeleton,
  Stack,
  VisuallyHidden,
  WIDE_QUERY,
  cx,
  useMediaQuery,
} from '@djafat/ui';
import { CategoryIcon } from '@djafat/ui/category-icon';
import { Alert, Button, Switch } from '@/components/ui-client';
import {
  DishPanel,
  type DishPanelNotice,
  type DishSave,
  type DishSaveResult,
} from '@/components/DishPanel';
import { SectionCategoryModal } from '@/components/SectionCategoryModal';
import { StepBackLink } from '@/components/StepBackLink';
import { API_BASE_URL, api } from '@/lib/api';
import { errorText } from '@/lib/application';
import { clearSession } from '@/lib/auth-storage';
import { dishCategories, placeOf } from '@/lib/dish-category';
import { dishLine, runSave, saveSteps, type SaveStep } from '@/lib/menu';
import { canResizePhoto } from '@/lib/photo';
import styles from './page.module.css';

type LoadState = 'loading' | 'ready' | 'error';

interface PanelState {
  /** null: a new dish, in `categoryId` (empty: to be chosen). */
  readonly productId: string | null;
  readonly categoryId: string;
  /** The panel's identity: a new one for another dish and after a save; the same while a failed save is retried. */
  readonly instance: number;
}

let panelInstances = 0;
const nextInstance = () => (panelInstances += 1);

/** SPEC-032-05 R6: one sending of « Enregistrer ». */
function sendStep(productId: string, step: SaveStep): Promise<unknown> {
  switch (step.kind) {
    case 'dish':
      return api.restaurant.products.update(productId, step.input);
    case 'availability':
      return api.restaurant.products.setAvailability(productId, step.isAvailable);
    case 'group':
      return api.restaurant.products.updateOptionGroup(step.groupId, step.input);
    case 'new-group':
      return api.restaurant.products.createOptionGroup(productId, step.input);
  }
}

function findProduct(
  categories: readonly ManagementCategory[],
  productId: string,
): ManagementProduct | null {
  for (const category of categories) {
    const product = category.products.find((item) => item.id === productId);
    if (product) return product;
  }
  return null;
}

/**
 * The menu (Bloc 10, docs/33 §menu; FEAT-032, SPEC-032-05; FEAT-052, SPEC-052-01 R3): by category — picked from
 * DJAFAT's list with each dish, never created here —, each dish with its photo, its price, its option groups and « Disponible » / « Épuisé », saved at once (R1). Touching a dish opens its panel (R2): on the
 * right from 905 px, the list still in view and the dish marked; from the bottom under it. Both
 * `restaurant_owner` and `restaurant_staff` hold `menus:write` (R7, docs/19), so this page is not owner-gated.
 */
export default function MenuPage() {
  const router = useRouter();
  const wide = useMediaQuery(WIDE_QUERY);
  const [state, setState] = useState<LoadState>('loading');
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [currency, setCurrency] = useState('XAF');
  const [categories, setCategories] = useState<readonly ManagementCategory[]>([]);
  const [panel, setPanel] = useState<PanelState | null>(null);
  const [notice, setNotice] = useState<DishPanelNotice | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [types, setTypes] = useState<readonly CategoryType[]>([]);
  const [toPlace, setToPlace] = useState<ManagementCategory | null>(null);

  const handleUnauthorized = useCallback(
    (err: unknown) => {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return true;
      }
      return false;
    },
    [router],
  );

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [profile, menu, list] = await Promise.all([
        api.restaurant.getMine(),
        api.restaurant.getMenu(),
        api.restaurant.categories.types(),
      ]);
      setRestaurantId(profile.id);
      setCurrency(profile.currency);
      setCategories([...menu]);
      setTypes(list);
      setState('ready');
    } catch (err) {
      if (handleUnauthorized(err)) return;
      setState('error');
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    void load();
  }, [load]);

  /**
   * The menu read again in place — never `load()`, whose skeleton would unmount the open panel (D1.3.2.V.C). A
   * failed reading keeps the list as it is.
   */
  async function refresh(): Promise<readonly ManagementCategory[] | null> {
    try {
      const menu = [...(await api.restaurant.getMenu())];
      setCategories(menu);
      return menu;
    } catch (err) {
      handleUnauthorized(err);
      return null;
    }
  }

  function patchProduct(productId: string, patch: Partial<ManagementProduct>) {
    setCategories((current) =>
      current.map((category) => ({
        ...category,
        products: category.products.map((product) =>
          product.id === productId ? { ...product, ...patch } : product,
        ),
      })),
    );
  }

  const panelProduct = panel?.productId ? findProduct(categories, panel.productId) : null;

  // A dish that left the menu closes its panel.
  useEffect(() => {
    if (panel?.productId && state === 'ready' && !panelProduct) setPanel(null);
  }, [panel, panelProduct, state]);

  function openDish(product: ManagementProduct, category: ManagementCategory) {
    setNotice(null);
    setPanel({
      productId: product.id,
      categoryId: product.categoryId ?? category.id,
      instance: nextInstance(),
    });
  }

  function addDish(category: ManagementCategory | null) {
    setNotice(null);
    setPanel({ productId: null, categoryId: category?.id ?? '', instance: nextInstance() });
  }

  function closePanel() {
    const productId = panel?.productId;
    setPanel(null);
    setNotice(null);
    if (productId) {
      window.requestAnimationFrame(() =>
        document.querySelector<HTMLElement>(`[data-dish="${productId}"]`)?.focus(),
      );
    }
  }

  // R1: « Disponible » / « Épuisé », saved at once; a refusal puts the switch back and says so.
  async function toggleAvailability(product: ManagementProduct) {
    const next = !product.isAvailable;
    setListError(null);
    patchProduct(product.id, { isAvailable: next });
    try {
      await api.restaurant.products.setAvailability(product.id, next);
    } catch (err) {
      if (handleUnauthorized(err)) return;
      patchProduct(product.id, { isAvailable: product.isAvailable });
      setListError(
        `${product.name} : ${errorText(err, 'la disponibilité n’a pas pu changer. Réessayez.')}`,
      );
    }
  }

  // R3: the photo leaves at once and shows in the panel and the list without reloading.
  async function uploadPhoto(productId: string, photo: Blob) {
    try {
      const result = await api.restaurant.products.uploadPhoto(productId, photo);
      patchProduct(productId, { imageUrl: result.imageUrl });
    } catch (err) {
      if (handleUnauthorized(err)) return;
      throw err;
    }
  }

  /**
   * R6: a new dish is created first; then what changed leaves in order. A failure stops there: what passed stays,
   * the failure is said, the menu is read again (« Erreurs et cas limites »).
   */
  async function saveDish({ baseline, values }: DishSave): Promise<DishSaveResult> {
    setNotice(null);
    if (baseline && saveSteps(baseline, values.form, values.rules, values.newGroup).length === 0) {
      setNotice({ tone: 'info', text: 'Aucun changement à enregistrer.' });
      return { kind: 'unchanged' };
    }
    const outcome = await runSave(baseline, values, {
      create: (input) => {
        if (!restaurantId) return Promise.reject(new Error('restaurant not read'));
        return api.restaurant.products.create(restaurantId, input);
      },
      send: sendStep,
    });
    if (!outcome.ok && handleUnauthorized(outcome.error)) return { kind: 'failed', product: null };
    const menu = await refresh();
    const saved = outcome.productId && menu ? findProduct(menu, outcome.productId) : null;
    if (outcome.ok) {
      setPanel({
        productId: outcome.productId,
        categoryId: values.form.categoryId,
        instance: nextInstance(),
      });
      setNotice({ tone: 'success', text: 'Plat enregistré.' });
      return { kind: 'saved' };
    }
    const message = errorText(outcome.error, 'L’enregistrement n’a pas abouti. Réessayez.');
    setNotice({
      tone: 'danger',
      text: outcome.passed > 0 ? `Enregistré en partie. ${message}` : message,
    });
    // A dish created before the refusal: the same panel goes on with it (never created twice).
    const createdId = outcome.productId;
    if (!baseline && createdId) {
      setPanel((current) => current && { ...current, productId: createdId });
    }
    return { kind: 'failed', product: saved };
  }

  // SPEC-052-01 R3: a whole category taken off the customers' menu, or put back.
  async function toggleSection(section: ManagementCategory) {
    setListError(null);
    try {
      await api.restaurant.categories.update(section.id, { isActive: !section.isActive });
      await refresh();
    } catch (err) {
      if (handleUnauthorized(err)) return;
      setListError(`${section.name} : ${errorText(err, 'rien n’a changé. Réessayez.')}`);
    }
  }

  // SPEC-052-01 R3: the dishes of a section named before the list go to one of its categories.
  async function placeSection(section: ManagementCategory, value: string) {
    const place = placeOf(value);
    const kind =
      'kind' in place ? place.kind : categories.find((c) => c.id === place.categoryId)?.kind;
    if (!kind) return;
    try {
      await api.restaurant.categories.update(section.id, { kind });
      await refresh();
    } catch (err) {
      if (handleUnauthorized(err)) return;
      throw err;
    }
  }

  if (state === 'loading') {
    return (
      <Stack gap="sm" aria-busy="true" aria-label="Chargement du menu">
        <Skeleton height={40} />
        <Skeleton height={400} radius="8px" />
      </Stack>
    );
  }
  if (state === 'error') {
    return (
      <ErrorState
        title="Impossible de charger le menu"
        action={<Button onClick={() => void load()}>Réessayer</Button>}
      />
    );
  }

  // A section shows with its first dish: the restaurant never sees an empty category (R3).
  const sections = categories.filter((category) => category.products.length > 0);
  const choices = dishCategories(types, categories);
  const panelOpen = panel !== null && (panel.productId === null || panelProduct !== null);

  return (
    <Stack gap="lg">
      <StepBackLink />
      <div className={cx(styles['head'])}>
        <Heading level={1}>Menu</Heading>
        <Button size="md" disabled={!restaurantId} onClick={() => addDish(null)}>
          <Icon name="plus" size={16} />
          Ajouter un plat
        </Button>
      </div>

      {listError && (
        <Alert tone="danger" onDismiss={() => setListError(null)}>
          {listError}
        </Alert>
      )}

      {sections.length === 0 && !panelOpen ? (
        <EmptyState
          icon={<Icon name="utensils" size={24} />}
          title="Votre menu est vide"
          message="Ajoutez votre premier plat : vous choisissez sa catégorie dans la liste, avec son icône."
        />
      ) : (
        <div className={cx(styles['layout'], panelOpen && wide && styles['withPanel'])}>
          <div className={cx(styles['list'])}>
            {sections.map((category) => (
              <section
                key={category.id}
                className={cx(styles['category'])}
                aria-labelledby={`category-${category.id}`}
              >
                <div className={cx(styles['categoryHead'])}>
                  <div className={cx(styles['categoryTitle'])}>
                    {/* FEAT-052 (SPEC-052-01 R5): the icon its customers see. */}
                    <CategoryIcon
                      icon={category.icon}
                      size={24}
                      className={cx(styles['categoryIcon'])}
                    />
                    <Heading level={2} size="h3" id={`category-${category.id}`}>
                      {category.name}
                    </Heading>
                    {!category.isActive && <Badge tone="neutral">Masquée</Badge>}
                  </div>
                  <div className={cx(styles['categoryActions'])}>
                    {category.kind === null && (
                      <Button size="md" variant="ghost" onClick={() => setToPlace(category)}>
                        <Icon name="tag" size={16} />
                        Choisir sa catégorie
                        <VisuallyHidden>{` : ${category.name}`}</VisuallyHidden>
                      </Button>
                    )}
                    <Button size="md" variant="ghost" onClick={() => void toggleSection(category)}>
                      <Icon name={category.isActive ? 'eye-off' : 'eye'} size={16} />
                      {category.isActive ? 'Masquer' : 'Afficher'}
                      <VisuallyHidden>{` ${category.name}`}</VisuallyHidden>
                    </Button>
                    <Button size="md" variant="secondary" onClick={() => addDish(category)}>
                      <Icon name="plus" size={16} />
                      Ajouter un plat
                      <VisuallyHidden>{` dans ${category.name}`}</VisuallyHidden>
                    </Button>
                  </div>
                </div>

                <ul className={cx(styles['dishes'])}>
                  {category.products.map((product) => {
                    const open = panelOpen && panel?.productId === product.id;
                    const line = dishLine(product);
                    return (
                      <li key={product.id} className={cx(styles['dish'], open && styles['open'])}>
                        <button
                          type="button"
                          className={cx(styles['dishButton'])}
                          data-dish={product.id}
                          aria-expanded={wide ? open : undefined}
                          onClick={() => openDish(product, category)}
                        >
                          {line.photo ? (
                            canResizePhoto(line.photo, API_BASE_URL) ? (
                              // FEAT-038: resized and in AVIF (a few KiB) instead of the original
                              // photo (up to 176 KiB for a 52 px thumbnail).
                              <Image
                                src={line.photo}
                                alt=""
                                width={52}
                                height={52}
                                className={cx(styles['thumb'])}
                              />
                            ) : (
                              <img src={line.photo} alt="" className={cx(styles['thumb'])} />
                            )
                          ) : (
                            <span className={cx(styles['thumb'], styles['thumbNone'])}>
                              <Icon name="utensils" size={20} />
                            </span>
                          )}
                          <span className={cx(styles['dishText'])}>
                            <span className={cx(styles['dishName'])}>
                              {line.name}
                              {open && <VisuallyHidden>, ouvert</VisuallyHidden>}
                            </span>
                            <span className={cx(styles['dishMeta'])}>{line.meta}</span>
                          </span>
                          {line.hidden && <Badge tone="neutral">Masqué</Badge>}
                        </button>
                        <Switch
                          className={cx(
                            styles['availability'],
                            !product.isAvailable && styles['soldOut'],
                          )}
                          label={line.availability}
                          tone="success"
                          aria-label={`Disponible — ${product.name}`}
                          checked={product.isAvailable}
                          onChange={() => void toggleAvailability(product)}
                        />
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          {panel && panelOpen && (
            <DishPanel
              key={`dish-panel-${panel.instance}`}
              product={panelProduct}
              categoryId={panel.categoryId}
              categories={choices}
              currency={currency}
              wide={wide}
              notice={notice}
              onClose={closePanel}
              onEdited={() => setNotice((current) => (current?.tone === 'danger' ? current : null))}
              onSave={saveDish}
              onPhoto={uploadPhoto}
            />
          )}
        </div>
      )}

      <SectionCategoryModal
        section={toPlace}
        categories={choices}
        onClose={() => setToPlace(null)}
        onSubmit={placeSection}
      />
    </Stack>
  );
}
