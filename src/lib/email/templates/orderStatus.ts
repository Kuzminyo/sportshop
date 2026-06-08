import { layout } from "./layout";

type Status =
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

const COPY: Record<
  Status,
  { title: string; preview: string; body: string }
> = {
  PAID: {
    title: "Оплату підтверджено!",
    preview: "Дякуємо! Ваше замовлення оплачено та готується.",
    body: "Дякуємо! Ваш платіж успішно проведено. Ми вже почали збирати замовлення.",
  },
  PROCESSING: {
    title: "Замовлення збираємо",
    preview: "Ваше замовлення в обробці на складі.",
    body: "Ваше замовлення зараз збирається. Ми надішлемо нове повідомлення, коли воно вирушить до вас.",
  },
  SHIPPED: {
    title: "Замовлення відправлено",
    preview: "Ваше замовлення вирушило до вас!",
    body: "Гарні новини — ваше замовлення вже в дорозі! Очікуйте на доставку найближчим часом.",
  },
  DELIVERED: {
    title: "Замовлення доставлено",
    preview: "Ваше замовлення доставлено. Гарної покупки!",
    body: "Ваше замовлення вже у вас. Сподіваємось, ви в захваті! Залиште відгук — це допоможе іншим зробити правильний вибір.",
  },
  CANCELLED: {
    title: "Замовлення скасовано",
    preview: "Замовлення скасовано.",
    body: "На жаль, ваше замовлення було скасовано. Якщо це сталось випадково — напишіть нам, ми все виправимо.",
  },
  REFUNDED: {
    title: "Кошти повернено",
    preview: "Ми повернули кошти за ваше замовлення.",
    body: "Ми повернули кошти за ваше замовлення. Зазвичай вони з'являються на картці протягом 3–7 робочих днів.",
  },
};

export function orderStatusEmail(opts: {
  customerName: string;
  orderNumber: string;
  status: Status;
}) {
  const copy = COPY[opts.status];
  const APP_URL =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.AUTH_URL ??
    "http://localhost:3000";

  const body = `
    <p style="margin:0 0 16px;">Привіт, <strong>${escape(opts.customerName)}</strong>!</p>
    <p style="margin:0 0 16px;color:#a1a1aa;">${copy.body}</p>
    <p style="margin:0 0 24px;">
      Замовлення:
      <strong style="font-family:'Oswald',Impact,sans-serif;letter-spacing:0.5px;">
        ${escape(opts.orderNumber)}
      </strong>
    </p>
  `;

  return {
    subject: `${copy.title} · ${opts.orderNumber}`,
    html: layout({
      preview: copy.preview,
      title: copy.title,
      bodyHtml: body,
      ctaHref: `${APP_URL}/checkout/success?ref=${encodeURIComponent(opts.orderNumber)}`,
      ctaLabel: "Деталі замовлення",
    }),
    text: `${copy.title}\n${copy.body}\nЗамовлення: ${opts.orderNumber}\n${APP_URL}/checkout/success?ref=${encodeURIComponent(opts.orderNumber)}`,
  };
}

function escape(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
