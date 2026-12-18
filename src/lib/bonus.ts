import { prisma } from "@/lib/prisma";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import {
  WELCOME_BONUS,
  bonusForSubtotal,
} from "@/lib/bonus-rules";

/**
 * Bonus (loyalty) program. 1 bonus = 1 ₴.
 *
 *  - WELCOME: one-time bonus when a customer registers (first Google sign-in)
 *  - EARN:    % of the order subtotal, credited when the order is DELIVERED
 *  - SPEND:   bonuses used as a discount at checkout (capped share of subtotal)
 *  - REFUND:  spent bonuses returned when the order is CANCELLED / REFUNDED
 *  - REVOKE:  earned bonuses taken back when a delivered order is REFUNDED
 *
 * Every movement is a row in BonusTransaction; User.bonusBalance is the sum.
 */
export {
  WELCOME_BONUS,
  EARN_RATE,
  MAX_SPEND_SHARE,
  maxBonusSpend,
  bonusForSubtotal,
} from "@/lib/bonus-rules";

type Tx = Prisma.TransactionClient;

/** One-time welcome bonus for a newly registered customer. Idempotent. */
export async function grantWelcomeBonus(userId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const exists = await tx.bonusTransaction.findFirst({
      where: { userId, type: "WELCOME" },
      select: { id: true },
    });
    if (exists) return;
    await addBonus(tx, {
      userId,
      type: "WELCOME",
      amount: WELCOME_BONUS,
      description: "Привітальний бонус за реєстрацію",
    });
  });
}

/**
 * Attach guest orders placed with this email (before the customer signed in)
 * to their account, so they show up in the order history.
 */
export async function linkGuestOrders(
  userId: string,
  email: string,
): Promise<number> {
  const res = await prisma.order.updateMany({
    where: { userId: null, email: { equals: email, mode: "insensitive" } },
    data: { userId },
  });
  return res.count;
}

/**
 * Deduct bonuses for a new order inside the order-creation transaction.
 * Returns the amount actually deducted (0 if nothing to spend).
 */
export async function spendBonusForOrder(
  tx: Tx,
  input: { userId: string; orderId: string; orderNumber: string; amount: number },
): Promise<number> {
  if (input.amount <= 0) return 0;
  // Conditional decrement guards against spending the same balance twice
  const res = await tx.user.updateMany({
    where: { id: input.userId, bonusBalance: { gte: input.amount } },
    data: { bonusBalance: { decrement: input.amount } },
  });
  if (res.count === 0) return 0;
  await tx.bonusTransaction.create({
    data: {
      userId: input.userId,
      orderId: input.orderId,
      type: "SPEND",
      amount: -input.amount,
      description: `Оплата замовлення ${input.orderNumber}`,
    },
  });
  return input.amount;
}

/**
 * Apply bonus side effects of an order status change. Safe to call more than
 * once: each operation happens at most once per order (unique orderId+type).
 */
export async function applyBonusOnStatusChange(
  orderId: string,
  newStatus: OrderStatus,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        userId: true,
        orderNumber: true,
        subtotal: true,
        bonusUsed: true,
        bonusEarned: true,
        bonusTransactions: { select: { type: true } },
      },
    });
    if (!order?.userId) return;
    const done = new Set(order.bonusTransactions.map((t) => t.type));
    const userId = order.userId;

    if (newStatus === "DELIVERED" && !done.has("EARN")) {
      const amount = bonusForSubtotal(order.subtotal);
      if (amount > 0) {
        await addBonus(tx, {
          userId,
          orderId,
          type: "EARN",
          amount,
          description: `Нараховано за замовлення ${order.orderNumber}`,
        });
        await tx.order.update({
          where: { id: orderId },
          data: { bonusEarned: amount },
        });
      }
    }

    if (newStatus === "CANCELLED" || newStatus === "REFUNDED") {
      if (order.bonusUsed > 0 && done.has("SPEND") && !done.has("REFUND")) {
        await addBonus(tx, {
          userId,
          orderId,
          type: "REFUND",
          amount: order.bonusUsed,
          description: `Повернення бонусів за замовлення ${order.orderNumber}`,
        });
      }
      if (order.bonusEarned > 0 && done.has("EARN") && !done.has("REVOKE")) {
        // Never push the balance below zero
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { bonusBalance: true },
        });
        const amount = Math.min(order.bonusEarned, user?.bonusBalance ?? 0);
        await addBonus(tx, {
          userId,
          orderId,
          type: "REVOKE",
          amount: -amount,
          description: `Анульовано бонуси за замовлення ${order.orderNumber}`,
        });
      }
    }
  });
}

async function addBonus(
  tx: Tx,
  input: {
    userId: string;
    orderId?: string;
    type: "WELCOME" | "EARN" | "REFUND" | "REVOKE";
    amount: number;
    description: string;
  },
) {
  await tx.bonusTransaction.create({
    data: {
      userId: input.userId,
      orderId: input.orderId,
      type: input.type,
      amount: input.amount,
      description: input.description,
    },
  });
  if (input.amount !== 0) {
    await tx.user.update({
      where: { id: input.userId },
      data: { bonusBalance: { increment: input.amount } },
    });
  }
}
