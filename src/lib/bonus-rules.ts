/**
 * Bonus program rules — pure values/functions, safe to import on the client.
 * 1 bonus = 1 ₴.
 */
export const WELCOME_BONUS = 100;
export const EARN_RATE = 0.05; // 5% від суми товарів
export const MAX_SPEND_SHARE = 0.3; // бонусами можна оплатити до 30% суми товарів

/** How many bonuses may be applied to an order with this subtotal. */
export function maxBonusSpend(subtotal: number, balance: number): number {
  return Math.max(0, Math.min(balance, Math.floor(subtotal * MAX_SPEND_SHARE)));
}

/** Bonuses a customer will earn for an order with this subtotal. */
export function bonusForSubtotal(subtotal: number): number {
  return Math.floor(subtotal * EARN_RATE);
}
