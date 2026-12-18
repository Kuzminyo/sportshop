import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { restoreOrderStock } from "@/lib/orders";
import { applyBonusOnStatusChange } from "@/lib/bonus";
import {
  buildWebhookAck,
  verifyWebhookSignature,
} from "@/lib/wayforpay";

/**
 * WayForPay calls this URL server-to-server with the payment result.
 * We:
 *  1. Verify HMAC_MD5 signature
 *  2. Update Order.status + Payment.status
 *  3. (On Declined) restore stock
 *  4. Respond with our own signed ACK so WayForPay marks the callback as received
 */
export async function POST(req: Request) {
  let payload: WayForPayWebhookPayload;
  try {
    payload = (await req.json()) as WayForPayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  if (!verifyWebhookSignature(payload)) {
    return NextResponse.json(
      { error: "INVALID_SIGNATURE" },
      { status: 400 },
    );
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber: payload.orderReference },
    include: { payment: true },
  });

  if (!order) {
    return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
  }

  const status = payload.transactionStatus.toUpperCase();
  const isApproved = status === "APPROVED";
  const isDeclined =
    status === "DECLINED" ||
    status === "EXPIRED" ||
    status === "REFUSED";

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { orderId: order.id },
      data: {
        status: isApproved
          ? "APPROVED"
          : isDeclined
            ? "DECLINED"
            : "PENDING",
        transactionId: payload.orderReference,
        raw: JSON.parse(JSON.stringify(payload)),
      },
    });
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: isApproved
          ? "PAID"
          : isDeclined
            ? "CANCELLED"
            : "PENDING",
      },
    });
  });

  // Restore stock for cancelled orders (only once)
  if (isDeclined && order.status !== "CANCELLED") {
    await restoreOrderStock(order.id);
    // Return bonuses the customer spent on this order
    await applyBonusOnStatusChange(order.id, "CANCELLED");
  }

  return NextResponse.json(buildWebhookAck(payload.orderReference));
}

type WayForPayWebhookPayload = {
  merchantAccount: string;
  orderReference: string;
  amount: number | string;
  currency: string;
  authCode?: string;
  cardPan?: string;
  transactionStatus: string;
  reasonCode: number | string;
  merchantSignature: string;
};
