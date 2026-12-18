import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import {
  providerForPaymentMethod,
  type PaymentMethod,
} from "@/lib/payment-methods";
import { maxBonusSpend, spendBonusForOrder } from "@/lib/bonus";

const FREE_SHIPPING_THRESHOLD = 2000;
const SHIPPING_COST = 80;

export type DeliveryMethod =
  | "np-branch"
  | "np-courier"
  | "ukrposhta"
  | "pickup";
export type { PaymentMethod } from "@/lib/payment-methods";

export type CreateOrderInput = {
  userId?: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  city: string;
  branch: string; // адреса/відділення
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  comment?: string;
  /** Pay part of the order with bonuses (signed-in customers only) */
  useBonus?: boolean;
  items: {
    variantId: string;
    quantity: number;
  }[];
};

export type CreateOrderResult = {
  orderId: string;
  orderNumber: string;
  subtotal: number;
  shipping: number;
  bonusUsed: number;
  total: number;
  paymentMethod: PaymentMethod;
  items: {
    name: string;
    price: number;
    quantity: number;
  }[];
};

/**
 * Generate a human-readable order number: SP-YYMMDD-XXXX (хex)
 * Example: SP-251206-A4B2
 */
export function generateOrderNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear() % 100).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const tail = randomBytes(2).toString("hex").toUpperCase();
  return `SP-${yy}${mm}${dd}-${tail}`;
}

/**
 * Create an order in a single transaction:
 *  1. Lock & validate stock for every variant
 *  2. Decrement stock (reservation)
 *  3. Create Order + OrderItem (snapshot product info)
 *  4. Create empty Payment row
 *
 * Throws { code, message } if validation fails.
 */
export async function createOrder(
  input: CreateOrderInput,
): Promise<CreateOrderResult> {
  if (input.items.length === 0) {
    throw new OrderError("EMPTY_CART", "Корзина порожня");
  }

  const variantIds = input.items.map((i) => i.variantId);

  return prisma.$transaction(async (tx) => {
    // 1. Fetch variants with product info (snapshot data)
    const variants = await tx.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: {
        product: {
          include: {
            brand: { select: { name: true } },
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
          },
        },
      },
    });

    if (variants.length !== variantIds.length) {
      throw new OrderError(
        "VARIANT_NOT_FOUND",
        "Один із товарів недоступний",
      );
    }

    const variantById = new Map(variants.map((v) => [v.id, v]));

    // 2. Check stock + compute subtotal
    let subtotal = 0;
    const orderItems: Array<{
      variantId: string;
      productName: string;
      productSlug: string;
      image: string | null;
      size: string;
      color: string;
      price: number;
      quantity: number;
    }> = [];

    for (const item of input.items) {
      const v = variantById.get(item.variantId)!;
      if (v.stock < item.quantity) {
        throw new OrderError(
          "OUT_OF_STOCK",
          `«${v.product.name}» (${v.size}, ${v.color}) — залишилось ${v.stock} шт.`,
        );
      }
      const price = v.price ?? v.product.basePrice;
      subtotal += price * item.quantity;
      orderItems.push({
        variantId: v.id,
        productName: v.product.name,
        productSlug: v.product.slug,
        image: v.product.images[0]?.url ?? null,
        size: v.size,
        color: v.color,
        price,
        quantity: item.quantity,
      });
    }

    // 3. Compute shipping
    const shipping =
      input.deliveryMethod === "pickup" || subtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : SHIPPING_COST;

    // 3b. Bonus discount (deducted from the balance after the order exists)
    let bonusUsed = 0;
    if (input.useBonus && input.userId) {
      const user = await tx.user.findUnique({
        where: { id: input.userId },
        select: { bonusBalance: true },
      });
      bonusUsed = maxBonusSpend(subtotal, user?.bonusBalance ?? 0);
    }
    const total = subtotal + shipping - bonusUsed;

    // 4. Decrement stock
    for (const item of input.items) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    // 5. Create order
    const orderNumber = generateOrderNumber();
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId: input.userId,
        email: input.email,
        status: "PENDING",
        subtotal,
        shipping,
        bonusUsed,
        total,
        customerName: `${input.firstName} ${input.lastName}`.trim(),
        phone: input.phone,
        city: input.city || "—",
        shippingLine: input.branch || "—",
        deliveryMethod: input.deliveryMethod,
        comment: input.comment || null,
        items: {
          create: orderItems.map((it) => ({
            variantId: it.variantId,
            productName: it.productName,
            productSlug: it.productSlug,
            image: it.image,
            size: it.size,
            color: it.color,
            price: it.price,
            quantity: it.quantity,
          })),
        },
        payment: {
          create: {
            provider: providerForPaymentMethod(input.paymentMethod),
            amount: total,
            currency: "UAH",
            status: "PENDING",
          },
        },
      },
    });

    if (bonusUsed > 0 && input.userId) {
      const spent = await spendBonusForOrder(tx, {
        userId: input.userId,
        orderId: order.id,
        orderNumber,
        amount: bonusUsed,
      });
      if (spent !== bonusUsed) {
        throw new OrderError("INVALID_INPUT", "Недостатньо бонусів на рахунку");
      }
    }

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      subtotal,
      shipping,
      bonusUsed,
      total,
      paymentMethod: input.paymentMethod,
      items: orderItems.map((it) => ({
        name: `${it.productName} (${it.size}/${it.color})`,
        price: it.price,
        quantity: it.quantity,
      })),
    };
  });
}

/**
 * Restore stock for an order (used when order is cancelled).
 */
export async function restoreOrderStock(orderId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const items = await tx.orderItem.findMany({
      where: { orderId, variantId: { not: null } },
    });
    for (const item of items) {
      if (!item.variantId) continue;
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { increment: item.quantity } },
      });
    }
  });
}

export class OrderError extends Error {
  constructor(
    public readonly code:
      | "EMPTY_CART"
      | "VARIANT_NOT_FOUND"
      | "OUT_OF_STOCK"
      | "INVALID_INPUT",
    message: string,
  ) {
    super(message);
    this.name = "OrderError";
  }
}
