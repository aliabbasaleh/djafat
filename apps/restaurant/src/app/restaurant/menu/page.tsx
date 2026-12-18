'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ApiClientError, type ManagementCategory, type ManagementProduct } from '@djafat/sdk';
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
import { Alert, Button, Switch } from '@/components/ui-client';
import { CategoryFormModal, type CategoryFormValues } from '@/components/CategoryFormModal';
import {
  DishPanel,
  type DishPanelNotice,
  type DishSave,
  type DishSaveResult,
} from '@/components/DishPanel';
import { StepBackLink } from '@/components/StepBackLink';
import { API_BASE_URL, api } from '@/lib/api';
import { errorText } from '@/lib/application';
import { clearSession } from '@/lib/auth-storage';
import { dishLine, runSave, saveSteps, type SaveStep } from '@/lib/menu';
import { canResizePhoto } from '@/lib/photo';
import styles from './page.module.css';

type LoadState = 'loading' | 'ready' | 'error';

interface PanelState {
  /** null: a new dish, in `categoryId`. */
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
 * The menu (Bloc 10, docs/33 §menu; FEAT-032, SPEC-032-05): by category, each dish with its photo, its price, its
 * option groups and « Disponible » / « Épuisé », saved at once (R1). Touching a dish opens its panel (R2): on the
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
  const [categoryModal, setCategoryModal] = useState<{
    open: boolean;
    category: ManagementCategory | null;
  }>({ open: false, category: null });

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
      const [profile, menu] = await Promise.all([
        api.restaurant.getMine(),
        api.restaurant.getMenu(),
      ]);
      setRestaurantId(profile.id);
      setCurrency(profile.currency);
      setCategories([...menu]);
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

  function addDish(category: ManagementCategory) {
    setNotice(null);
    setPanel({ productId: null, categoryId: category.id, instance: nextInstance() });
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

  async function submitCategory(values: CategoryFormValues) {
    try {
      if (categoryModal.category) {
        await api.restaurant.categories.update(categoryModal.category.id, values);
      } else if (restaurantId) {
        await api.restaurant.categories.create(restaurantId, values);
      }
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

  const panelOpen = panel !== null && (panel.productId === null || panelProduct !== null);

  return (
    <Stack gap="lg">
      <StepBackLink />
      <div className={cx(styles['head'])}>
        <Heading level={1}>Menu</Heading>
        <Button
          size="md"
          variant="secondary"
          disabled={!restaurantId}
          onClick={() => setCategoryModal({ open: true, category: null })}
        >
          <Icon name="plus" size={16} />
          Nouvelle catégorie
        </Button>
      </div>

      {listError && (
        <Alert tone="danger" onDismiss={() => setListError(null)}>
          {listError}
        </Alert>
      )}

      {categories.length === 0 ? (
        <EmptyState
          icon={<Icon name="utensils" size={24} />}
          title="Aucune catégorie"
          message="Créez une première catégorie pour y ajouter vos plats."
        />
      ) : (
        <div className={cx(styles['layout'], panelOpen && wide && styles['withPanel'])}>
          <div className={cx(styles['list'])}>
            {categories.map((category) => (
              <section
                key={category.id}
                className={cx(styles['category'])}
                aria-labelledby={`category-${category.id}`}
              >
                <div className={cx(styles['categoryHead'])}>
                  <div className={cx(styles['categoryTitle'])}>
                    <Heading level={2} size="h3" id={`category-${category.id}`}>
                      {category.name}
                    </Heading>
                    {!category.isActive && <Badge tone="neutral">Masquée</Badge>}
                  </div>
                  <div className={cx(styles['categoryActions'])}>
                    <Button
                      size="md"
                      variant="ghost"
                      onClick={() => setCategoryModal({ open: true, category })}
                    >
                      <Icon name="pencil" size={16} />
                      Renommer
                      <VisuallyHidden>{` ${category.name}`}</VisuallyHidden>
                    </Button>
                    <Button size="md" variant="secondary" onClick={() => addDish(category)}>
                      <Icon name="plus" size={16} />
                      Ajouter un plat
                      <VisuallyHidden>{` dans ${category.name}`}</VisuallyHidden>
                    </Button>
                  </div>
                </div>

                {category.products.length === 0 ? (
                  <p className={cx(styles['noDish'])}>Aucun plat dans cette catégorie.</p>
                ) : (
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
                )}
              </section>
            ))}
          </div>

          {panel && panelOpen && (
            <DishPanel
              key={`dish-panel-${panel.instance}`}
              product={panelProduct}
              categoryId={panel.categoryId}
              categories={categories}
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

      <CategoryFormModal
        open={categoryModal.open}
        category={categoryModal.category}
        onClose={() => setCategoryModal({ open: false, category: null })}
        onSubmit={submitCategory}
      />
    </Stack>
  );
}
