import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * WayForPay returnUrl — the browser is redirected here after payment.
 * WFP sends a POST with payment fields; we just want to land the user
 * on a GET success/cancel page based on the order status (which the
 * webhook has typically already updated).
 *
 * Both GET and POST are supported; both resolve to a 303 redirect.
 */
async function handle(req: Request): Promise<Response> {
  const url = new URL(req.url);
  let ref = url.searchParams.get("ref") ?? "";

  // POST from WayForPay carries form-encoded body; pull orderReference if needed
  if (!ref && req.method === "POST") {
    const ct = req.headers.get("content-type") ?? "";
    try {
      if (ct.includes("application/json")) {
        const body = (await req.json()) as { orderReference?: string };
        ref = body.orderReference ?? "";
      } else {
        const form = await req.formData();
        ref = (form.get("orderReference") as string) ?? "";
      }
    } catch {
      /* ignore body parsing errors */
    }
  }

  const origin = url.origin;

  if (!ref) {
    return NextResponse.redirect(`${origin}/checkout/cancel`, 303);
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber: ref },
    select: { status: true },
  });

  const path =
    order?.status === "CANCELLED"
      ? "/checkout/cancel"
      : "/checkout/success";

  return NextResponse.redirect(
    `${origin}${path}?ref=${encodeURIComponent(ref)}`,
    303,
  );
}

export const GET = handle;
export const POST = handle;
