import { layout } from "./layout";
import {
  PAYMENT_DETAILS_UK,
  type PaymentMethod,
} from "@/lib/payment-methods";

export type OrderConfirmationData = {
  orderNumber: string;
  customerName: string;
  items: {
    name: string;
    size: string;
    color: string;
    quantity: number;
    price: number;
    image: string | null;
  }[];
  subtotal: number;
  shipping: number;
  total: number;
  deliveryMethod: string;
  city: string;
  shippingLine: string;
  paymentMethod: PaymentMethod;
};

const DELIVERY_LABEL: Record<string, string> = {
  "np-branch": "Нова Пошта (відділення)",
  "np-courier": "Нова Пошта (кур'єр)",
  ukrposhta: "Укрпошта",
  pickup: "Самовивіз",
};

export function orderConfirmationEmail(data: OrderConfirmationData) {
  const SURFACE_2 = "#1a1a1a";
  const BORDER = "#262626";
  const MUTED = "#a1a1aa";
  const ACCENT = "#d7fc03";
  const APP_URL =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.AUTH_URL ??
    "http://localhost:3000";

  const itemsHtml = data.items
    .map(
      (i) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid ${BORDER};">
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td width="64" valign="top">
                ${
                  i.image
                    ? `<img src="${i.image}" alt="" width="56" height="56" style="display:block;border-radius:8px;background:#f4f4f5;object-fit:cover;"/>`
                    : ""
                }
              </td>
              <td valign="middle" style="padding-left:12px;">
                <p style="margin:0;font-size:14px;font-weight:600;line-height:1.3;">
                  ${escape(i.name)}
                </p>
                <p style="margin:4px 0 0;font-size:12px;color:${MUTED};">
                  ${escape(i.size)} · ${escape(i.color)} · ×${i.quantity}
                </p>
              </td>
              <td valign="middle" align="right" style="font-weight:700;white-space:nowrap;">
                ${(i.price * i.quantity).toLocaleString("uk-UA")} ₴
              </td>
            </tr>
          </table>
        </td>
      </tr>`,
    )
    .join("");

  const payment = PAYMENT_DETAILS_UK[data.paymentMethod];

  const body = `
    <p style="margin:0 0 16px;">
      Привіт, <strong>${escape(data.customerName)}</strong>!
    </p>
    <p style="margin:0 0 24px;color:${MUTED};">
      Дякуємо за замовлення в SPORTSHOP. Нижче — деталі. Ми зв'яжемося з вами в найближчий час.
    </p>

    <!-- Order summary box -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${SURFACE_2};border:1px solid ${BORDER};border-radius:16px;margin-bottom:24px;">
      <tr>
        <td style="padding:20px;">
          <p style="margin:0;font-size:11px;color:${MUTED};text-transform:uppercase;letter-spacing:1.5px;font-weight:600;">
            Замовлення №
          </p>
          <p style="margin:4px 0 0;font-family:'Oswald',Impact,sans-serif;font-size:24px;font-weight:700;letter-spacing:0.5px;">
            ${escape(data.orderNumber)}
          </p>
        </td>
      </tr>
    </table>

    <!-- Items -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:16px;">
      ${itemsHtml}
    </table>

    <!-- Totals -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:24px;">
      <tr>
        <td style="padding:8px 0;color:${MUTED};font-size:14px;">Сума</td>
        <td align="right" style="padding:8px 0;font-size:14px;">${data.subtotal.toLocaleString("uk-UA")} ₴</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:${MUTED};font-size:14px;">Доставка</td>
        <td align="right" style="padding:8px 0;font-size:14px;${data.shipping === 0 ? `color:${ACCENT};` : ""}">
          ${data.shipping === 0 ? "Безкоштовно" : `${data.shipping.toLocaleString("uk-UA")} ₴`}
        </td>
      </tr>
      <tr>
        <td style="padding:16px 0 0;border-top:1px solid ${BORDER};font-size:13px;color:${MUTED};text-transform:uppercase;letter-spacing:1px;">
          До сплати
        </td>
        <td align="right" style="padding:16px 0 0;border-top:1px solid ${BORDER};font-family:'Oswald',Impact,sans-serif;font-size:28px;font-weight:700;">
          ${data.total.toLocaleString("uk-UA")} ₴
        </td>
      </tr>
    </table>

    <!-- Delivery + Payment cards -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:8px;">
      <tr>
        <td width="48%" valign="top" style="background:${SURFACE_2};border:1px solid ${BORDER};border-radius:12px;padding:14px;">
          <p style="margin:0;font-size:11px;color:${MUTED};text-transform:uppercase;letter-spacing:1px;font-weight:600;">Доставка</p>
          <p style="margin:6px 0 0;font-size:13px;font-weight:600;">
            ${escape(DELIVERY_LABEL[data.deliveryMethod] ?? data.deliveryMethod)}
          </p>
          <p style="margin:4px 0 0;font-size:12px;color:${MUTED};line-height:1.4;">
            ${escape(data.city)}${data.shippingLine && data.shippingLine !== "—" ? `, ${escape(data.shippingLine)}` : ""}
          </p>
        </td>
        <td width="4%"></td>
        <td width="48%" valign="top" style="background:${SURFACE_2};border:1px solid ${BORDER};border-radius:12px;padding:14px;">
          <p style="margin:0;font-size:11px;color:${MUTED};text-transform:uppercase;letter-spacing:1px;font-weight:600;">Оплата</p>
          <p style="margin:6px 0 0;font-size:13px;font-weight:600;">${escape(payment.label)}</p>
          <p style="margin:4px 0 0;font-size:12px;color:${MUTED};">
            ${escape(payment.shortDescription)}
          </p>
        </td>
      </tr>
    </table>
  `;

  return {
    subject: `Замовлення ${data.orderNumber} прийнято · SPORTSHOP`,
    html: layout({
      preview: `Дякуємо за замовлення №${data.orderNumber}! Сума ${data.total.toLocaleString("uk-UA")} ₴`,
      title: "Дякуємо за замовлення!",
      bodyHtml: body,
      ctaHref: `${APP_URL}/checkout/success?ref=${encodeURIComponent(data.orderNumber)}`,
      ctaLabel: "Деталі замовлення",
    }),
    text: `Дякуємо за замовлення №${data.orderNumber}!\nСума: ${data.total.toLocaleString("uk-UA")} ₴\nПереглянути: ${APP_URL}/checkout/success?ref=${encodeURIComponent(data.orderNumber)}`,
  };
}

function escape(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
