/**
 * FEAT-055 (SPEC-055-01 R1 to R3, R6): the numbers of the sign-in card, the same as the kit's
 * (`packages/ui/src/auth/Auth.module.css`). Pure.
 */

/** From this width the delivery route runs behind the card. */
export const AUTH_ROUTE_FROM = 905;
/** The route draws itself from left to right, as in the kit (`djafat-route`). */
export const ROUTE_DRAW_MS = 1100;
export const ROUTE_DRAW_CURVE = [0.4, 0, 0.2, 1] as const;
/** From this width the card sits in the middle of the window, and short fields go two by two. */
export const AUTH_ROOMY_FROM = 600;

export interface AuthLayout {
  readonly centred: boolean;
  readonly margin: number;
  /** Inside the card: above, on each side, below. */
  readonly padding: readonly [number, number, number];
  readonly radius: number;
  readonly pairs: boolean;
}

export function authLayout(width: number): AuthLayout {
  return width >= AUTH_ROOMY_FROM
    ? { centred: true, margin: 32, padding: [32, 36, 28], radius: 24, pairs: true }
    : { centred: false, margin: 12, padding: [20, 20, 20], radius: 20, pairs: false };
}

/** The route's curve, drawn in the kit for a 1000 × 1000 picture, stretched to the window. */
export function routePath(width: number, height: number): string {
  const at = (x: number, y: number) =>
    `${Math.round((x * width) / 1000)} ${Math.round((y * height) / 1000)}`;
  return `M${at(80, 760)}C${at(260, 1040)} ${at(340, 560)} ${at(500, 500)}S${at(760, 420)} ${at(910, 220)}`;
}
