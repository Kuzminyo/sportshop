export const PAYMENT_METHOD_VALUES = ["card", "cod"] as const;

export type PaymentMethod = (typeof PAYMENT_METHOD_VALUES)[number];

export type PaymentDisplay = {
  method: PaymentMethod;
  provider: "wayforpay" | "cod";
  providerLabel: string;
  label: string;
  shortDescription: string;
};

const PAYMENT_PROVIDERS: Record<PaymentMethod, PaymentDisplay["provider"]> = {
  card: "wayforpay",
  cod: "cod",
};

export const PAYMENT_DETAILS_UK: Record<PaymentMethod, PaymentDisplay> = {
  card: {
    method: "card",
    provider: "wayforpay",
    providerLabel: "WayForPay",
    label: "Онлайн-оплата на сайті",
    shortDescription: "Visa / Mastercard, Apple Pay, Google Pay",
  },
  cod: {
    method: "cod",
    provider: "cod",
    providerLabel: "Накладений платіж",
    label: "Накладений платіж у відділенні Нової Пошти",
    shortDescription: "Оплата при отриманні",
  },
};

export function providerForPaymentMethod(method: PaymentMethod) {
  return PAYMENT_PROVIDERS[method];
}

export function paymentMethodFromProvider(
  provider: string | null | undefined,
): PaymentMethod {
  return provider === "wayforpay" ? "card" : "cod";
}

export function paymentDisplayFromProvider(
  provider: string | null | undefined,
): PaymentDisplay {
  return PAYMENT_DETAILS_UK[paymentMethodFromProvider(provider)];
}
