"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  Check,
  CreditCard,
  MapPin,
  Package,
  Phone,
  Mail,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import type { PaymentMethod } from "@/lib/payment-methods";
import type { DeliveryMethod } from "@/lib/orders";

export type { DeliveryMethod };

export type CheckoutFormData = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  branch: string;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  comment: string;
  agreed: boolean;
};

export function allowsCashOnDelivery(deliveryMethod: DeliveryMethod): boolean {
  return deliveryMethod === "np-branch";
}

function selectedBorderCls(selected: boolean): string {
  return selected
    ? "border-accent bg-accent/5 shadow-[0_0_0_1px_rgba(215,252,3,0.4)]"
    : "border-border bg-surface hover:border-zinc-700";
}

function methodIconCls(selected: boolean, size: string): string {
  return `flex ${size} items-center justify-center rounded-lg ${
    selected ? "bg-accent text-accent-foreground" : "bg-surface-2 text-muted"
  }`;
}

/* ============================================================
   Reusable Field
   ============================================================ */
export function Field({
  label,
  icon: Icon,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  autoComplete,
}: {
  label: string;
  icon: typeof User;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
        {label}
      </label>
      <div
        className={`flex items-center gap-3 rounded-xl border bg-surface px-4 transition-colors ${
          error
            ? "border-red-400"
            : "border-border focus-within:border-accent"
        }`}
      >
        <Icon size={16} className="text-muted" />
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-label={label}
          className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-muted/50"
        />
      </div>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}

/* ============================================================
   Step 1 — Contact
   ============================================================ */
export function StepContact({
  form,
  errors,
  update,
}: {
  form: CheckoutFormData;
  errors: Partial<Record<keyof CheckoutFormData, string>>;
  update: <K extends keyof CheckoutFormData>(k: K, v: CheckoutFormData[K]) => void;
}) {
  const t = useTranslations("Checkout");
  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl">{t("step1")}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t("firstName")}
          icon={User}
          value={form.firstName}
          onChange={(v) => update("firstName", v)}
          error={errors.firstName}
          autoComplete="given-name"
        />
        <Field
          label={t("lastName")}
          icon={User}
          value={form.lastName}
          onChange={(v) => update("lastName", v)}
          error={errors.lastName}
          autoComplete="family-name"
        />
        <Field
          label={t("email")}
          icon={Mail}
          type="email"
          value={form.email}
          onChange={(v) => update("email", v)}
          error={errors.email}
          autoComplete="email"
          placeholder="you@example.com"
        />
        <Field
          label={t("phone")}
          icon={Phone}
          type="tel"
          value={form.phone}
          onChange={(v) => update("phone", v)}
          error={errors.phone}
          autoComplete="tel"
          placeholder="+380 67 123 45 67"
        />
      </div>
    </div>
  );
}

/* ============================================================
   Step 2 — Delivery
   ============================================================ */
export function StepDelivery({
  form,
  errors,
  update,
}: {
  form: CheckoutFormData;
  errors: Partial<Record<keyof CheckoutFormData, string>>;
  update: <K extends keyof CheckoutFormData>(k: K, v: CheckoutFormData[K]) => void;
}) {
  const t = useTranslations("Checkout");

  const methods: {
    value: DeliveryMethod;
    label: string;
    icon: typeof Truck;
  }[] = [
    { value: "np-branch", label: t("novaPoshta"), icon: Package },
    { value: "np-courier", label: t("novaPoshtaCourier"), icon: Truck },
    { value: "ukrposhta", label: t("ukrPoshta"), icon: Package },
    { value: "pickup", label: t("pickup"), icon: MapPin },
  ];

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl">{t("step2")}</h2>

      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
          {t("deliveryMethod")}
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {methods.map((m) => {
            const selected = form.deliveryMethod === m.value;
            const Icon = m.icon;
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => update("deliveryMethod", m.value)}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${selectedBorderCls(selected)}`}
              >
                <span className={methodIconCls(selected, "h-10 w-10")}>
                  <Icon size={18} />
                </span>
                <span className="text-sm font-medium">{m.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {form.deliveryMethod !== "pickup" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field
            label={t("city")}
            icon={MapPin}
            value={form.city}
            onChange={(v) => update("city", v)}
            error={errors.city}
            placeholder={t("cityPlaceholder")}
          />
          {form.deliveryMethod === "np-branch" && (
            <Field
              label={t("branch")}
              icon={Package}
              value={form.branch}
              onChange={(v) => update("branch", v)}
              error={errors.branch}
              placeholder={t("branchPlaceholder")}
            />
          )}
          {form.deliveryMethod !== "np-branch" && (
            <Field
              label="Адреса"
              icon={MapPin}
              value={form.branch}
              onChange={(v) => update("branch", v)}
              error={errors.branch}
              placeholder="вул. Хрещатик, 22, кв. 5"
            />
          )}
        </motion.div>
      )}

      {form.deliveryMethod === "pickup" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-border bg-surface p-5"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <MapPin size={18} />
            </span>
            <div>
              <p className="font-semibold">SPORTSHOP Київ</p>
              <p className="mt-1 text-sm text-muted">
                вул. Хрещатик, 22 · Пн-Нд 10:00-21:00
              </p>
              <p className="mt-3 text-xs uppercase tracking-wider text-accent">
                {t("shippingFree")}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

/* ============================================================
   Step 3 — Payment
   ============================================================ */
export function StepPayment({
  form,
  errors,
  update,
}: {
  form: CheckoutFormData;
  errors: Partial<Record<keyof CheckoutFormData, string>>;
  update: <K extends keyof CheckoutFormData>(k: K, v: CheckoutFormData[K]) => void;
}) {
  const t = useTranslations("Checkout");
  const codAvailable = allowsCashOnDelivery(form.deliveryMethod);

  const methods: {
    value: PaymentMethod;
    label: string;
    hint: string;
    badge: string;
    disabled?: boolean;
    disabledHint?: string;
    icon: typeof CreditCard;
  }[] = [
    {
      value: "card",
      label: t("payCard"),
      hint: t("payCardHint"),
      badge: t("payCardBadge"),
      icon: CreditCard,
    },
    {
      value: "cod",
      label: t("payCod"),
      hint: t("payCodHint"),
      badge: t("payCodBadge"),
      disabled: !codAvailable,
      disabledHint: t("payCodUnavailable"),
      icon: Wallet,
    },
  ];

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl">{t("step3")}</h2>

      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
          {t("paymentMethod")}
        </legend>
        <div className="grid gap-2">
          {methods.map((m) => {
            const selected = form.paymentMethod === m.value;
            const Icon = m.icon;
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => {
                  if (!m.disabled) update("paymentMethod", m.value);
                }}
                disabled={m.disabled}
                aria-pressed={selected}
                className={`flex items-center gap-4 rounded-xl border p-4 text-left transition-all ${
                  selected
                    ? selectedBorderCls(true)
                    : `${selectedBorderCls(false)} disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-border`
                }`}
              >
                <span className={methodIconCls(selected, "h-12 w-12")}>
                  <Icon size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{m.label}</p>
                    <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      {m.badge}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {m.disabled ? m.disabledHint : m.hint}
                  </p>
                </div>
                <span
                  className={`h-5 w-5 rounded-full border-2 transition-colors ${
                    selected ? "border-accent bg-accent" : "border-border"
                  }`}
                />
              </button>
            );
          })}
        </div>
        {errors.paymentMethod && (
          <p className="mt-2 text-xs text-red-400">{errors.paymentMethod}</p>
        )}
      </fieldset>

      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
          {t("comment")}
        </label>
        <textarea
          value={form.comment}
          onChange={(e) => update("comment", e.target.value)}
          placeholder={t("commentPlaceholder")}
          aria-label={t("comment")}
          rows={3}
          className="w-full resize-none rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none transition-colors focus:border-accent"
        />
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:bg-surface-2">
        <input
          type="checkbox"
          checked={form.agreed}
          onChange={(e) => update("agreed", e.target.checked)}
          aria-label={t("agreement")}
          className="peer sr-only"
        />
        <span
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-all ${
            form.agreed
              ? "border-accent bg-accent text-accent-foreground"
              : errors.agreed
                ? "border-red-400"
                : "border-border"
          }`}
        >
          {form.agreed && <Check size={12} strokeWidth={3} />}
        </span>
        <span className="text-sm leading-relaxed">
          {t("agreement")}
          {errors.agreed && (
            <span className="ml-2 text-xs text-red-400">{errors.agreed}</span>
          )}
        </span>
      </label>
    </div>
  );
}
