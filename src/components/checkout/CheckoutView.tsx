"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Gift,
  ShoppingBag,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { useCart } from "@/store/cart";
import { bonusForSubtotal, maxBonusSpend } from "@/lib/bonus-rules";
import type { PaymentMethod } from "@/lib/payment-methods";
import {
  type CheckoutFormData,
  type DeliveryMethod,
  allowsCashOnDelivery,
  StepContact,
  StepDelivery,
  StepPayment,
} from "./checkout-steps";

const FREE_SHIPPING_THRESHOLD = 2000;
const SHIPPING_COST = 80;
const EASE = [0.22, 1, 0.36, 1] as const;

type Step = 0 | 1 | 2;
type ContactField = "firstName" | "lastName" | "email";

const INITIAL: CheckoutFormData = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  city: "",
  branch: "",
  deliveryMethod: "np-branch",
  paymentMethod: "card",
  comment: "",
  agreed: false,
};

function isContactField(key: keyof CheckoutFormData): key is ContactField {
  return key === "firstName" || key === "lastName" || key === "email";
}

function useCartHydrated() {
  return useSyncExternalStore(
    (onStoreChange) => useCart.persist.onFinishHydration(onStoreChange),
    () => useCart.persist.hasHydrated(),
    () => false,
  );
}

function buildContactDefaults(session: ReturnType<typeof useSession>["data"]) {
  const fullName = session?.user?.name ?? "";
  const [first = "", ...rest] = fullName.trim().split(/\s+/);
  return { firstName: fullName ? first : "", lastName: rest.join(" "), email: session?.user?.email ?? "" };
}

function mergeContactForm(
  form: CheckoutFormData,
  touched: Partial<Record<ContactField, boolean>>,
  defaults: ReturnType<typeof buildContactDefaults>,
): CheckoutFormData {
  return {
    ...form,
    firstName: touched.firstName ? form.firstName : form.firstName || defaults.firstName,
    lastName: touched.lastName ? form.lastName : form.lastName || defaults.lastName,
    email: touched.email ? form.email : form.email || defaults.email,
  };
}

async function callOrdersAPI(
  form: CheckoutFormData,
  items: { variantId: string; quantity: number }[],
  useBonus: boolean,
) {
  return fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: form.email, firstName: form.firstName, lastName: form.lastName,
      phone: form.phone, city: form.city, branch: form.branch,
      deliveryMethod: form.deliveryMethod, paymentMethod: form.paymentMethod,
      comment: form.comment || undefined, items, useBonus,
    }),
  });
}

function useSubmitOrder(
  checkoutForm: CheckoutFormData,
  cartItems: { variantId: string; quantity: number }[],
  useBonus: boolean,
  t: ReturnType<typeof useTranslations<"Checkout">>,
  setErrors: (e: Partial<Record<keyof CheckoutFormData, string>>) => void,
) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function submit() {
    const e = validateCheckoutStep(2, checkoutForm, t);
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await callOrdersAPI(checkoutForm, cartItems, useBonus);
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.message || data.error || "Помилка створення замовлення. Спробуйте ще раз.");
        setSubmitting(false);
        return;
      }
      if (data.paymentMethod === "card" && data.wayforpay) {
        submitToWayForPay(data.wayforpay);
      } else {
        useCart.getState().clear();
        router.push(`/checkout/success?ref=${encodeURIComponent(data.orderNumber)}`);
      }
    } catch (err) {
      console.error(err);
      setSubmitError("Не вдалося з'єднатися з сервером. Перевірте мережу.");
      setSubmitting(false);
    }
  }

  return { submitting, submitError, submit };
}

function validateCheckoutStep(
  step: Step,
  form: CheckoutFormData,
  t: ReturnType<typeof useTranslations<"Checkout">>,
): Partial<Record<keyof CheckoutFormData, string>> {
  const e: Partial<Record<keyof CheckoutFormData, string>> = {};
  if (step === 0) {
    if (!form.firstName.trim()) e.firstName = t("required");
    if (!form.lastName.trim()) e.lastName = t("required");
    if (!form.email.trim()) e.email = t("required");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = t("invalidEmail");
    if (!form.phone.trim()) e.phone = t("required");
    else if (!/^[+\d][\d\s()-]{8,}$/.test(form.phone))
      e.phone = t("invalidPhone");
  }
  if (step === 1) {
    if (form.deliveryMethod !== "pickup") {
      if (!form.city.trim()) e.city = t("required");
      if (form.deliveryMethod === "np-branch" && !form.branch.trim())
        e.branch = t("required");
    }
  }
  if (step === 2) {
    if (
      form.paymentMethod === "cod" &&
      !allowsCashOnDelivery(form.deliveryMethod)
    ) {
      e.paymentMethod = t("payCodUnavailable");
    }
    if (!form.agreed) e.agreed = t("required");
  }
  return e;
}

function CheckoutNavButtons({
  step,
  submitting,
  paymentMethod,
  onBack,
  onNext,
  onSubmit,
  t,
}: {
  step: Step;
  submitting: boolean;
  paymentMethod: PaymentMethod;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
  t: ReturnType<typeof useTranslations<"Checkout">>;
}) {
  return (
    <div className="mt-8 flex items-center justify-between gap-3">
      {step > 0 ? (
        <button
          onClick={onBack}
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground disabled:opacity-50"
        >
          <ArrowLeft size={16} /> {t("back")}
        </button>
      ) : (
        <span />
      )}

      {step < 2 ? (
        <button
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3 text-sm font-bold uppercase tracking-wider text-accent-foreground transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          {t("next")} <ArrowRight size={16} />
        </button>
      ) : (
        <button
          onClick={onSubmit}
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3 text-sm font-bold uppercase tracking-wider text-accent-foreground transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70"
        >
          {submitting ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent-foreground border-t-transparent" />
              {t("processing")}
            </>
          ) : paymentMethod === "card" ? (
            <>
              {t("placeOrder")} <CreditCard size={16} />
            </>
          ) : (
            <>
              {t("placeOrderCod")} <Check size={16} />
            </>
          )}
        </button>
      )}
    </div>
  );
}

function useCheckoutState(bonusBalance: number | null) {
  const t = useTranslations("Checkout");
  const items = useCart((s) => s.items);
  const subtotal = useCart((s) => s.totalPrice());
  const cartHydrated = useCartHydrated();
  const router = useRouter();
  const { data: session } = useSession();

  const [step, setStep] = useState<Step>(0);
  const [form, setForm] = useState<CheckoutFormData>(INITIAL);
  const [contactTouched, setContactTouched] = useState<Partial<Record<ContactField, boolean>>>({});
  const [errors, setErrors] = useState<Partial<Record<keyof CheckoutFormData, string>>>({});

  const contactDefaults = useMemo(() => buildContactDefaults(session), [session]);
  const checkoutForm = useMemo<CheckoutFormData>(() => mergeContactForm(form, contactTouched, contactDefaults), [contactDefaults, contactTouched, form]);
  const cartItems = useMemo(() => items.map((it) => ({ variantId: it.variantId, quantity: it.quantity })), [items]);

  useEffect(() => {
    if (cartHydrated && items.length === 0) router.replace("/cart");
  }, [cartHydrated, items.length, router]);

  const shipping = useMemo(() => {
    if (checkoutForm.deliveryMethod === "pickup") return 0;
    if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
    return SHIPPING_COST;
  }, [checkoutForm.deliveryMethod, subtotal]);

  const [useBonus, setUseBonus] = useState(false);
  const bonusAvailable = maxBonusSpend(subtotal, bonusBalance ?? 0);
  const bonusDiscount = useBonus ? bonusAvailable : 0;

  function update<K extends keyof CheckoutFormData>(key: K, value: CheckoutFormData[K]) {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "deliveryMethod" && !allowsCashOnDelivery(next.deliveryMethod as DeliveryMethod) && next.paymentMethod === "cod") {
        next.paymentMethod = "card";
      }
      return next;
    });
    if (isContactField(key)) setContactTouched((touched) => ({ ...touched, [key]: true }));
    if (errors[key] || (key === "deliveryMethod" && errors.paymentMethod)) {
      setErrors((e) => ({ ...e, [key]: undefined, ...(key === "deliveryMethod" ? { paymentMethod: undefined } : {}) }));
    }
  }

  function goNext() {
    const e = validateCheckoutStep(step, checkoutForm, t);
    setErrors(e);
    if (Object.keys(e).length === 0 && step < 2) setStep((step + 1) as Step);
  }
  function goBack() { if (step > 0) setStep((step - 1) as Step); }

  const { submitting, submitError, submit } = useSubmitOrder(checkoutForm, cartItems, bonusDiscount > 0, t, setErrors);

  const bonus = { balance: bonusBalance, available: bonusAvailable, discount: bonusDiscount, useBonus, setUseBonus };

  return { t, step, checkoutForm, errors, submitting, submitError, shipping, subtotal, bonus, cartHydrated, items, update, goNext, goBack, submit };
}

export function CheckoutView({ bonusBalance }: { bonusBalance: number | null }) {
  const { t, step, checkoutForm, errors, submitting, submitError, shipping, subtotal, bonus, cartHydrated, items, update, goNext, goBack, submit } = useCheckoutState(bonusBalance);

  if (!cartHydrated || items.length === 0) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-end justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            — Step {step + 1} / 3
          </span>
          <h1 className="font-display mt-3 text-5xl leading-none sm:text-6xl">
            {t("title")}
          </h1>
        </div>
        <Link
          href="/cart"
          className="hidden items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-accent sm:flex"
        >
          <ArrowLeft size={16} /> {t("back")}
        </Link>
      </div>

      <Stepper step={step} t={t} />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="relative min-h-[480px] overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              {step === 0 && <StepContact form={checkoutForm} errors={errors} update={update} />}
              {step === 1 && <StepDelivery form={checkoutForm} errors={errors} update={update} />}
              {step === 2 && <StepPayment form={checkoutForm} errors={errors} update={update} />}
            </motion.div>
          </AnimatePresence>

          {submitError && step === 2 && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 rounded-xl border border-red-400/50 bg-red-500/10 p-3 text-sm text-red-300"
            >
              {submitError}
            </motion.div>
          )}

          <CheckoutNavButtons
            step={step}
            submitting={submitting}
            paymentMethod={checkoutForm.paymentMethod}
            onBack={goBack}
            onNext={goNext}
            onSubmit={submit}
            t={t}
          />
        </div>

        <OrderSummary
          subtotal={subtotal}
          shipping={shipping}
          total={subtotal + shipping - bonus.discount}
          bonus={bonus}
        />
      </div>
    </div>
  );
}

/* ============================================================
   Stepper
   ============================================================ */
function Stepper({
  step,
  t,
}: {
  step: Step;
  t: ReturnType<typeof useTranslations>;
}) {
  const steps = [
    { label: t("step1"), icon: User },
    { label: t("step2"), icon: Truck },
    { label: t("step3"), icon: Wallet },
  ];

  return (
    <div className="relative">
      <div className="absolute left-0 right-0 top-5 h-px bg-border" />
      <motion.div
        className="absolute left-0 top-5 h-px bg-accent"
        initial={false}
        animate={{ width: `${(step / 2) * 100}%` }}
        transition={{ duration: 0.5, ease: EASE }}
      />
      <ol className="relative flex justify-between">
        {steps.map((s, i) => {
          const active = i === step;
          const done = i < step;
          const Icon = s.icon;
          return (
            <li key={i} className="flex flex-col items-center gap-2">
              <motion.div
                animate={{
                  scale: active ? 1.1 : 1,
                  backgroundColor: done || active ? "#d7fc03" : "#1a1a1a",
                  color: done || active ? "#0a0a0a" : "#a1a1aa",
                }}
                transition={{ duration: 0.4, ease: EASE }}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border"
              >
                {done ? <Check size={18} /> : <Icon size={18} />}
              </motion.div>
              <span
                className={`hidden text-xs font-medium uppercase tracking-wider sm:block ${
                  active || done ? "text-foreground" : "text-muted"
                }`}
              >
                {s.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ============================================================
   Submit a hidden form to WayForPay (browser redirect)
   ============================================================ */
function submitToWayForPay(wfp: {
  url: string;
  fields: Record<string, string | string[]>;
}) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = wfp.url;
  form.acceptCharset = "utf-8";
  form.target = "_top";

  for (const [name, value] of Object.entries(wfp.fields)) {
    if (Array.isArray(value)) {
      for (const v of value) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = `${name}[]`;
        input.value = v;
        form.appendChild(input);
      }
    } else {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.appendChild(input);
    }
  }

  document.body.appendChild(form);
  form.submit();
}

/* ============================================================
   Order summary
   ============================================================ */
function OrderSummary({
  subtotal,
  shipping,
  total,
  bonus,
}: {
  subtotal: number;
  shipping: number;
  total: number;
  bonus: {
    balance: number | null;
    available: number;
    discount: number;
    useBonus: boolean;
    setUseBonus: (v: boolean) => void;
  };
}) {
  const t = useTranslations("Checkout");
  const tCart = useTranslations("Cart");
  const items = useCart((s) => s.items);

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display flex items-center gap-2 text-2xl">
          <ShoppingBag size={20} /> {t("yourOrder")}
        </h2>

        <ul className="mt-5 space-y-3">
          {items.map((it) => (
            <li key={it.variantId} className="flex items-center gap-3">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                <Image
                  src={it.image}
                  alt={it.name}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
                  {it.quantity}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs uppercase tracking-wider text-muted">
                  {it.brand}
                </p>
                <p className="truncate text-sm font-medium">{it.name}</p>
                <p className="text-xs text-muted">
                  {it.size} · {it.color}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums">
                {(it.price * it.quantity).toLocaleString("uk-UA")} ₴
              </p>
            </li>
          ))}
        </ul>

        <div className="my-5 h-px bg-border" />

        <dl className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted">{tCart("subtotal")}</dt>
            <dd className="font-semibold tabular-nums">
              {subtotal.toLocaleString("uk-UA")} ₴
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">{tCart("shipping")}</dt>
            <dd
              className={`font-semibold tabular-nums ${
                shipping === 0 ? "text-accent" : ""
              }`}
            >
              {shipping === 0
                ? tCart("shippingFree")
                : `${shipping.toLocaleString("uk-UA")} ₴`}
            </dd>
          </div>
          {bonus.discount > 0 && (
            <div className="flex items-center justify-between">
              <dt className="text-muted">{t("bonusDiscount")}</dt>
              <dd className="font-semibold tabular-nums text-accent">
                −{bonus.discount.toLocaleString("uk-UA")} ₴
              </dd>
            </div>
          )}
        </dl>

        {/* Bonuses: signed-in customers can spend them; guests get a hint */}
        <div className="mt-5 rounded-xl border border-border bg-surface-2 p-4 text-sm">
          {bonus.balance === null ? (
            <p className="flex gap-2 text-muted">
              <Gift size={16} className="mt-0.5 shrink-0 text-accent" />
              <Link href="/account/signin?callbackUrl=/checkout" className="hover:text-accent">
                {t("bonusSignIn")}
              </Link>
            </p>
          ) : (
            <>
              {bonus.available > 0 && (
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={bonus.useBonus}
                    onChange={(e) => bonus.setUseBonus(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]"
                  />
                  <span>
                    <span className="font-semibold">{t("bonusUse")}</span>
                    <span className="block text-xs text-muted">
                      {t("bonusAvailable", {
                        available: bonus.available,
                        balance: bonus.balance,
                      })}
                    </span>
                  </span>
                </label>
              )}
              <p
                className={`flex items-center gap-2 text-xs text-muted ${
                  bonus.available > 0 ? "mt-3" : ""
                }`}
              >
                <Gift size={14} className="shrink-0 text-accent" />
                {t("bonusWillEarn", { amount: bonusForSubtotal(subtotal) })}
              </p>
            </>
          )}
        </div>

        <div className="my-5 h-px bg-border" />

        <div className="flex items-end justify-between">
          <span className="text-sm uppercase tracking-wider text-muted">
            {tCart("total")}
          </span>
          <span className="font-display text-3xl font-bold tabular-nums">
            {total.toLocaleString("uk-UA")} ₴
          </span>
        </div>
      </div>
    </aside>
  );
}
