import { createHmac } from "crypto";

/**
 * WayForPay payment gateway integration.
 * Docs: https://wiki.wayforpay.com/uk/view/852102
 *
 * Flow:
 * 1. Build form with merchant + order fields + HMAC_MD5 signature
 * 2. Submit to https://secure.wayforpay.com/pay (POST, multipart/form-encoded)
 * 3. User pays, WayForPay POSTs result to serviceUrl (webhook) and redirects to returnUrl
 * 4. We verify signature on webhook, update Order/Payment status, respond with signed ACK
 */

const WFP_URL = "https://secure.wayforpay.com/pay";

export type WayForPayItem = {
  name: string;
  price: number; // UAH integer
  quantity: number;
};

export type WayForPayInput = {
  orderReference: string; // our Order.orderNumber
  amount: number; // total in UAH
  items: WayForPayItem[];
  clientFirstName: string;
  clientLastName: string;
  clientEmail: string;
  clientPhone: string;
  language?: "UA" | "EN" | "RU";
};

export type WayForPayForm = {
  url: string;
  fields: Record<string, string | string[]>;
};

/**
 * Generate a signed WayForPay form for client-side submission.
 * The frontend creates a hidden <form> with these fields and auto-submits.
 */
export function buildWayForPayForm(input: WayForPayInput): WayForPayForm {
  const merchantAccount = required("WAYFORPAY_MERCHANT_ACCOUNT");
  const merchantDomain = required("WAYFORPAY_DOMAIN");
  const secret = required("WAYFORPAY_MERCHANT_SECRET");
  const appUrl =
    process.env.AUTH_URL ?? process.env.APP_URL ?? "http://localhost:3000";

  const orderDate = Math.floor(Date.now() / 1000).toString();
  const currency = "UAH";
  const amountStr = input.amount.toFixed(2);

  const productNames = input.items.map((i) => i.name);
  const productCounts = input.items.map((i) => i.quantity.toString());
  const productPrices = input.items.map((i) => i.price.toFixed(2));

  // Signature spec: merchantAccount;merchantDomainName;orderReference;orderDate;amount;currency;
  // productName[0];productName[1];...;productCount[0];productCount[1];...;productPrice[0];...
  // All joined with ";"
  const signParts = [
    merchantAccount,
    merchantDomain,
    input.orderReference,
    orderDate,
    amountStr,
    currency,
    ...productNames,
    ...productCounts,
    ...productPrices,
  ];
  const signature = createHmac("md5", secret)
    .update(signParts.join(";"))
    .digest("hex");

  const fields: Record<string, string | string[]> = {
    merchantAccount,
    merchantDomainName: merchantDomain,
    merchantSignature: signature,
    orderReference: input.orderReference,
    orderDate,
    amount: amountStr,
    currency,
    productName: productNames,
    productCount: productCounts,
    productPrice: productPrices,
    clientFirstName: input.clientFirstName,
    clientLastName: input.clientLastName,
    clientEmail: input.clientEmail,
    clientPhone: input.clientPhone,
    language: input.language ?? "UA",
    returnUrl: `${appUrl}/api/checkout/return?ref=${input.orderReference}`,
    serviceUrl: `${appUrl}/api/webhooks/wayforpay`,
  };

  return { url: WFP_URL, fields };
}

/**
 * Verify the HMAC_MD5 signature WayForPay sends in their webhook payload.
 * Spec: merchantAccount;orderReference;amount;currency;authCode;cardPan;transactionStatus;reasonCode
 */
export function verifyWebhookSignature(payload: {
  merchantAccount: string;
  orderReference: string;
  amount: number | string;
  currency: string;
  authCode?: string;
  cardPan?: string;
  transactionStatus: string;
  reasonCode: number | string;
  merchantSignature: string;
}): boolean {
  const secret = required("WAYFORPAY_MERCHANT_SECRET");
  const parts = [
    payload.merchantAccount,
    payload.orderReference,
    String(payload.amount),
    payload.currency,
    payload.authCode ?? "",
    payload.cardPan ?? "",
    payload.transactionStatus,
    String(payload.reasonCode),
  ];
  const expected = createHmac("md5", secret)
    .update(parts.join(";"))
    .digest("hex");
  return expected === payload.merchantSignature;
}

/**
 * Build the ACK payload that WayForPay expects from us after the webhook.
 * Spec: orderReference;status;time → HMAC_MD5
 */
export function buildWebhookAck(orderReference: string) {
  const secret = required("WAYFORPAY_MERCHANT_SECRET");
  const time = Math.floor(Date.now() / 1000);
  const status = "accept";
  const signature = createHmac("md5", secret)
    .update([orderReference, status, time].join(";"))
    .digest("hex");
  return {
    orderReference,
    status,
    time,
    signature,
  };
}

function required(key: string): string {
  const v = process.env[key];
  if (!v) throw new Error(`Missing required env: ${key}`);
  return v;
}
