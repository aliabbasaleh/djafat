import { vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { clearSession, setSession } from '@/lib/auth-storage';

/**
 * FEAT-027: a fake of the site's `api` for component tests — only the calls the bar, the cart, the
 * orders and the Compte page make. A test file mocks `@/lib/api` with it:
 *
 *   vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));
 *
 * and calls `resetFakeApi()` before each test.
 */
export const fakeApi = {
  addresses: {
    list: vi.fn(),
    setDefault: vi.fn(),
    // FEAT-044: the address book's own calls.
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    setVoiceNote: vi.fn(),
    getVoiceNote: vi.fn(),
    removeVoiceNote: vi.fn(),
  },
  // FEAT-044 (SPEC-044-02 R3): « Repère proche » searches the shared landmarks.
  landmarks: { search: vi.fn() },
  cart: {
    getCart: vi.fn(),
    clear: vi.fn(),
    addItem: vi.fn(),
    quote: vi.fn(),
    updateItem: vi.fn(),
    removeItem: vi.fn(),
  },
  notifications: { unreadCount: vi.fn(), list: vi.fn(), markRead: vi.fn() },
  orders: { listMine: vi.fn(), get: vi.fn(), create: vi.fn() },
  payments: {
    methodsForOrder: vi.fn(),
    create: vi.fn(),
    claimTransfer: vi.fn(),
    // FEAT-045 (SPEC-045-02): « Payer autrement », and the order page after a reload.
    cancel: vi.fn(),
    get: vi.fn(),
  },
  // FEAT-043 (SPEC-043-02): « Recommander » reads each dish of the order before touching the cart.
  catalog: { listRestaurants: vi.fn(), listCategories: vi.fn(), getProduct: vi.fn() },
  auth: {
    methods: vi.fn(),
    signOut: vi.fn(),
    neighbourhoods: vi.fn(),
    // FEAT-029: the sign-in and sign-up calls.
    passwordLogin: vi.fn(),
    requestEmailCode: vi.fn(),
    verifyEmailCode: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    register: vi.fn(),
    verifyRegistration: vi.fn(),
    resendRegistration: vi.fn(),
    // FEAT-044 (SPEC-044-05): « Mon profil ».
    me: vi.fn(),
    updateName: vi.fn(),
    requestEmailVerification: vi.fn(),
    confirmEmail: vi.fn(),
    requestPhoneCode: vi.fn(),
    verifyPhone: vi.fn(),
    startPhoneWhatsapp: vi.fn(),
    changePassword: vi.fn(),
    becomeCourier: vi.fn(),
    registerRestaurant: vi.fn(),
  },
};

/** The public catalogue of the tests: three restaurants, three categories. */
export const CATALOG = [
  { id: 'r-fatime', slug: 'chez-fatime', name: 'Chez Fatimé', availability: 'OPEN' },
  { id: 'r-pizza', slug: 'pizza-ndjam', name: 'Pizza N’Djam', availability: 'CLOSED' },
  { id: 'r-sahel', slug: 'sahel-grill', name: 'Sahel Grill', availability: 'OPEN' },
] as const;
export const CATEGORIES = [
  { name: 'Pizzas', kind: null, icon: null, restaurantCount: 2 },
  { name: 'Grillades', kind: null, icon: null, restaurantCount: 3 },
  { name: 'Boissons', kind: null, icon: null, restaurantCount: 1 },
] as const;

export function resetFakeApi(): void {
  for (const group of Object.values(fakeApi)) {
    for (const fn of Object.values(group)) fn.mockReset();
  }
  fakeApi.addresses.list.mockResolvedValue([]);
  fakeApi.addresses.setDefault.mockResolvedValue({});
  fakeApi.addresses.create.mockRejectedValue(new Error('no address saved in this test'));
  fakeApi.addresses.update.mockRejectedValue(new Error('no address saved in this test'));
  fakeApi.addresses.remove.mockResolvedValue(undefined);
  fakeApi.addresses.setVoiceNote.mockResolvedValue({});
  fakeApi.addresses.getVoiceNote.mockResolvedValue(null);
  fakeApi.addresses.removeVoiceNote.mockResolvedValue(undefined);
  fakeApi.landmarks.search.mockResolvedValue([]);
  fakeApi.cart.getCart.mockResolvedValue({ cart: null });
  fakeApi.cart.clear.mockResolvedValue({ cart: null });
  fakeApi.cart.addItem.mockResolvedValue({});
  fakeApi.cart.updateItem.mockResolvedValue({});
  fakeApi.cart.removeItem.mockResolvedValue({});
  fakeApi.cart.quote.mockRejectedValue(new Error('no quote in this test'));
  fakeApi.notifications.unreadCount.mockResolvedValue({ unread: 0 });
  fakeApi.notifications.list.mockResolvedValue({ items: [], page: 1, limit: 10, total: 0 });
  fakeApi.notifications.markRead.mockResolvedValue({});
  fakeApi.orders.listMine.mockResolvedValue({ items: [], page: 1, limit: 20, total: 0 });
  fakeApi.orders.create.mockRejectedValue(new Error('no order in this test'));
  fakeApi.payments.methodsForOrder.mockResolvedValue([]);
  fakeApi.payments.create.mockRejectedValue(new Error('no payment in this test'));
  fakeApi.payments.claimTransfer.mockRejectedValue(new Error('no claim in this test'));
  fakeApi.payments.cancel.mockRejectedValue(new Error('no cancel in this test'));
  fakeApi.payments.get.mockRejectedValue(new Error('no payment read in this test'));
  // A search finds names, and « poulet » on two menus (SPEC-027-02 R9).
  fakeApi.catalog.listRestaurants.mockImplementation((params?: { readonly search?: string }) => {
    const text = params?.search?.toLowerCase();
    const items = CATALOG.filter(
      (r) =>
        text === undefined ||
        r.name.toLowerCase().includes(text) ||
        ('poulet braisé'.includes(text) && r.id !== 'r-pizza'),
    );
    return Promise.resolve({ items, page: 1, limit: 50, total: items.length, totalPages: 1 });
  });
  fakeApi.catalog.listCategories.mockResolvedValue(CATEGORIES);
  fakeApi.catalog.getProduct.mockRejectedValue(new Error('no product in this test'));
  fakeApi.auth.methods.mockResolvedValue({ methods: null });
  fakeApi.auth.signOut.mockResolvedValue({ revoked: true });
  fakeApi.auth.neighbourhoods.mockResolvedValue({ neighbourhoods: [] });
  fakeApi.auth.passwordLogin.mockRejectedValue(new Error('no sign-in in this test'));
  fakeApi.auth.requestEmailCode.mockResolvedValue({ status: 'sent' });
  fakeApi.auth.verifyEmailCode.mockRejectedValue(new Error('no code in this test'));
  fakeApi.auth.forgotPassword.mockResolvedValue({ status: 'sent' });
  fakeApi.auth.resetPassword.mockRejectedValue(new Error('no reset in this test'));
  fakeApi.auth.register.mockResolvedValue({ registrationId: 'reg-1' });
  fakeApi.auth.verifyRegistration.mockRejectedValue(new Error('no code in this test'));
  fakeApi.auth.resendRegistration.mockResolvedValue({});
  fakeApi.auth.me.mockRejectedValue(new Error('no profile in this test'));
  fakeApi.auth.updateName.mockRejectedValue(new Error('no name saved in this test'));
  fakeApi.auth.requestEmailVerification.mockResolvedValue({ status: 'sent' });
  fakeApi.auth.confirmEmail.mockRejectedValue(new Error('no e-mail code in this test'));
  fakeApi.auth.requestPhoneCode.mockResolvedValue({ status: 'sent' });
  fakeApi.auth.verifyPhone.mockRejectedValue(new Error('no phone code in this test'));
  fakeApi.auth.startPhoneWhatsapp.mockRejectedValue(new Error('no WhatsApp in this test'));
  fakeApi.auth.changePassword.mockRejectedValue(new Error('no password change in this test'));
  fakeApi.auth.becomeCourier.mockRejectedValue(new Error('no courier sign-up in this test'));
  fakeApi.auth.registerRestaurant.mockRejectedValue(new Error('no restaurant in this test'));
}

/**
 * FEAT-043 (SPEC-043-02): a dish of the public catalogue as `GET /products/:id` answers it — its
 * availability and its options' (one group, enough for « Recommander »'s check).
 */
export function productDetail(
  id: string,
  {
    available = true,
    options = [],
  }: {
    available?: boolean;
    options?: ReadonlyArray<{ readonly id: string; readonly isAvailable?: boolean }>;
  } = {},
) {
  return {
    id,
    slug: id,
    name: id,
    description: null,
    imageUrl: null,
    price: { minor: '1000', currency: 'XAF' },
    isAvailable: available,
    hasOptions: options.length > 0,
    restaurantId: 'r-fatime',
    categoryId: null,
    optionGroups:
      options.length === 0
        ? []
        : [
            {
              id: `g-${id}`,
              name: 'Options',
              selectionType: 'multiple',
              minSelections: 0,
              maxSelections: options.length,
              isRequired: false,
              options: options.map((o) => ({
                id: o.id,
                name: o.id,
                priceDelta: { minor: '0', currency: 'XAF' },
                isAvailable: o.isAvailable ?? true,
              })),
            },
          ],
  };
}

/**
 * FEAT-043 (SPEC-043-02): the catalogue offers these dishes; any other id answers 404, as the API
 * does for a dish taken off the menu.
 */
export function offerProducts(products: ReadonlyArray<ReturnType<typeof productDetail>>): void {
  const byId = new Map(products.map((p) => [p.id, p]));
  fakeApi.catalog.getProduct.mockImplementation((id: string) => {
    const product = byId.get(id);
    return product
      ? Promise.resolve(product)
      : Promise.reject(new ApiClientError({ status: 404, code: 'NOT_FOUND', message: 'gone' }));
  });
}

/** The test customer of the private environment. */
export const HAWA = {
  id: 'u-hawa',
  phone: '+23566555407',
  fullName: 'Hawa Oumar',
  roles: ['customer'],
} as const;

/** A signed-in session in this browser (the site's own storage). */
export function signIn(
  user: { id: string; phone: string; fullName: string | null; roles: readonly string[] } = HAWA,
): void {
  setSession({ access: 'access-token', refresh: 'refresh-token', user });
}

/** No session, no browser cart, no notice kept. */
export function resetBrowser(): void {
  clearSession();
  window.localStorage.clear();
  window.sessionStorage.clear();
}

/** An account cart with `count` dishes at `unitMinor` each. */
export function accountCart(count: number, unitMinor: number) {
  return {
    cart: {
      id: 'c-1',
      restaurantId: 'r-fatime',
      currency: 'XAF',
      status: 'active',
      items: [
        {
          id: 'i-1',
          productId: 'p-poulet',
          name: 'Poulet braisé',
          quantity: count,
          unitPrice: { minor: String(unitMinor), currency: 'XAF' },
          options: [],
        },
      ],
    },
  };
}

/** The quote of `accountCart(count, unitMinor)`, with a delivery fee (SPEC-028-01 R5). */
export function quoteFor(count: number, unitMinor: number, feeMinor = 1000) {
  const subtotal = count * unitMinor;
  const money = (minor: number) => ({ minor: String(minor), currency: 'XAF' });
  return {
    cartId: 'c-1',
    restaurantId: 'r-fatime',
    currency: 'XAF',
    lines: [
      {
        cartItemId: 'i-1',
        productId: 'p-poulet',
        name: 'Poulet braisé',
        quantity: count,
        lineTotal: money(subtotal),
      },
    ],
    subtotal: money(subtotal),
    deliveryFee: money(feeMinor),
    serviceFee: money(0),
    discount: money(0),
    tax: money(0),
    total: money(subtotal + feeMinor),
    computedAt: '2026-12-06T12:00:00.000Z',
    validUntil: '2026-12-06T12:15:00.000Z',
  };
}

/** Hawa's default address and a second one (SPEC-028-01-SC01, SC04). */
export const MAISON = {
  id: 'a-maison',
  label: 'Maison',
  quartier: 'Moursal',
  landmark: 'Près du marché',
  street: null,
  isDefault: true,
} as const;
export const BUREAU = {
  id: 'a-bureau',
  label: 'Bureau',
  quartier: 'Chagoua',
  landmark: null,
  street: 'Avenue Charles de Gaulle',
  isDefault: false,
} as const;

/** An order just created, « à payer », expiring in 15 minutes (SPEC-028-02). */
export function newOrder(nowMs: number, id = 'o-1', code = 'DJF-1001') {
  return {
    id,
    code,
    status: 'awaiting_payment',
    currency: 'XAF',
    restaurantId: 'r-fatime',
    courierId: null,
    subtotal: { minor: '4000', currency: 'XAF' },
    deliveryFee: { minor: '1000', currency: 'XAF' },
    commission: { minor: '0', currency: 'XAF' },
    courierFee: { minor: '0', currency: 'XAF' },
    total: { minor: '5000', currency: 'XAF' },
    expiresAt: new Date(nowMs + 900_000).toISOString(),
    placedAt: null,
    deliveredAt: null,
    items: [],
    createdAt: new Date(nowMs).toISOString(),
    updatedAt: new Date(nowMs).toISOString(),
  };
}

/** The payment methods of an order (FEAT-015 removes cash when it is not allowed). */
export const METHOD_CASH = {
  providerCode: 'cash',
  methodCode: 'cash_on_delivery',
  displayName: 'Espèces',
  capabilities: { collectedOnDelivery: true },
};
export const METHOD_AIRTEL = {
  providerCode: 'airtel_money',
  methodCode: 'mobile_money',
  displayName: 'Airtel Money',
  capabilities: { matchedByTransferReceipt: true },
};
export const METHOD_TIGO = {
  providerCode: 'tigo_cash',
  methodCode: 'mobile_money',
  displayName: 'Tigo Cash',
  capabilities: { matchedByTransferReceipt: true },
};

/** What `POST /payments` answers for a merchant wallet: its instructions (FEAT-009). */
export function walletPayment(id: string, operator: string) {
  return {
    status: 'created',
    payment: {
      id,
      orderId: 'o-1',
      providerCode: operator === 'Airtel Money' ? 'airtel_money' : 'tigo_cash',
      methodCode: 'mobile_money',
      status: 'pending',
      amount: { minor: '5000', currency: 'XAF' },
      providerRef: null,
      action: {
        type: 'none',
        instructions: `Envoyez 5 000 FCFA au +235 60 00 00 10 (DJAFAT) avec ${operator}, puis indiquez le numéro de transaction reçu par SMS.`,
      },
    },
  };
}
