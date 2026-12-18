import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createOrder, OrderError } from "@/lib/orders";
import { buildWayForPayForm } from "@/lib/wayforpay";
import { sendEmail } from "@/lib/email/client";
import { orderConfirmationEmail } from "@/lib/email/templates/orderConfirmation";
import { prisma } from "@/lib/prisma";
import {
  PAYMENT_METHOD_VALUES,
  paymentMethodFromProvider,
} from "@/lib/payment-methods";

const schema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(8),
  city: z.string().default(""),
  branch: z.string().default(""),
  deliveryMethod: z.enum(["np-branch", "np-courier", "ukrposhta", "pickup"]),
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES),
  comment: z.string().optional(),
  useBonus: z.boolean().optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_FAILED", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // Pull session — guest checkout is allowed, but if user is signed in
  // we link the order to their userId for the orders history.
  const session = await auth();

  try {
    const order = await createOrder({
      ...parsed.data,
      userId: session?.user?.id,
    });

    // Fire-and-forget order confirmation email (don't block response on email)
    void sendOrderConfirmation(order.orderNumber).catch((e) =>
      console.error("[orders] email failed:", e),
    );

    if (order.paymentMethod === "card") {
      const wfp = buildWayForPayForm({
        orderReference: order.orderNumber,
        amount: order.total,
        items: order.items,
        clientFirstName: parsed.data.firstName,
        clientLastName: parsed.data.lastName,
        clientEmail: parsed.data.email,
        clientPhone: parsed.data.phone,
        language: "UA",
      });
      return NextResponse.json({
        ok: true,
        orderId: order.orderId,
        orderNumber: order.orderNumber,
        paymentMethod: "card" as const,
        wayforpay: wfp,
      });
    }

    // Offline payment — no gateway redirect, just confirm.
    return NextResponse.json({
      ok: true,
      orderId: order.orderId,
      orderNumber: order.orderNumber,
      paymentMethod: order.paymentMethod,
    });
  } catch (e) {
    if (e instanceof OrderError) {
      return NextResponse.json(
        { error: e.code, message: e.message },
        { status: 409 },
      );
    }
    console.error("[orders] failed:", e);
    return NextResponse.json(
      {
        error: "INTERNAL",
        message: e instanceof Error ? e.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

/**
 * Fetch the freshly-created order (with items + payment) and email the customer.
 * Runs in the background — failure must not break the order flow.
 */
async function sendOrderConfirmation(orderNumber: string) {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: true,
      payment: { select: { provider: true } },
    },
  });
  if (!order) return;

  const tpl = orderConfirmationEmail({
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    items: order.items.map((it) => ({
      name: it.productName,
      size: it.size,
      color: it.color,
      quantity: it.quantity,
      price: it.price,
      image: it.image,
    })),
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    deliveryMethod: order.deliveryMethod,
    city: order.city,
    shippingLine: order.shippingLine,
    paymentMethod: paymentMethodFromProvider(order.payment?.provider),
  });

  await sendEmail({
    to: order.email,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
  });
}
