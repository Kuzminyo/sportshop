"use client";

import { useActionState, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Save, AlertCircle, CheckCircle2 } from "lucide-react";
import type { ActionState } from "@/lib/admin-products";
import { ImagesEditor, type ImageDraft } from "./ProductFormImages";
import { VariantsEditor, type VariantDraft } from "./ProductFormVariants";

type Brand = { id: string; name: string };
type Category = { id: string; name: string };

export type ProductFormInitial = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  gender: "MEN" | "WOMEN" | "UNISEX" | "KIDS";
  brandId: string;
  categoryId: string;
  basePrice: number;
  oldPrice: number | null;
  onSale: boolean;
  isActive: boolean;
  isFeatured: boolean;
  images: { url: string; alt: string | null }[];
  variants: {
    id: string;
    size: string;
    color: string;
    colorHex: string | null;
    price: number | null;
    stock: number;
  }[];
};

type Props = {
  mode: "create" | "edit";
  initial?: ProductFormInitial;
  brands: Brand[];
  categories: Category[];
  action: (
    prev: ActionState | null,
    formData: FormData,
  ) => Promise<ActionState>;
};

const EMPTY_INITIAL: ProductFormInitial = {
  name: "",
  slug: "",
  description: "",
  gender: "UNISEX",
  brandId: "",
  categoryId: "",
  basePrice: 0,
  oldPrice: null,
  onSale: false,
  isActive: true,
  isFeatured: false,
  images: [],
  variants: [],
};

const EASE = [0.22, 1, 0.36, 1] as const;

export function ProductForm({
  mode,
  initial = EMPTY_INITIAL,
  brands,
  categories,
  action,
}: Props) {
  const [state, formAction, pending] = useActionState<
    ActionState | null,
    FormData
  >(action, null);

  const [images, setImages] = useState<ImageDraft[]>(() =>
    initial.images.length
      ? initial.images.map((i) => ({ url: i.url, alt: i.alt ?? "" }))
      : [{ url: "", alt: "" }],
  );

  const [variants, setVariants] = useState<VariantDraft[]>(() =>
    initial.variants.length
      ? initial.variants.map((v) => ({
          id: v.id,
          size: v.size,
          color: v.color,
          colorHex: v.colorHex ?? "",
          price: v.price?.toString() ?? "",
          stock: v.stock.toString(),
        }))
      : [
          {
            size: "",
            color: "",
            colorHex: "",
            price: "",
            stock: "0",
          },
        ],
  );

  const fieldErrors = state && !state.ok ? state.fieldErrors ?? {} : {};

  return (
    <form action={formAction} encType="multipart/form-data" className="space-y-8">
      {initial.id && (
        <input type="hidden" name="productId" value={initial.id} />
      )}

      {/* Status banner */}
      <AnimatePresence>
        {state && !state.ok && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">{state.error}</p>
              {state.fieldErrors &&
                Object.entries(state.fieldErrors).length > 0 && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs opacity-90">
                    {Object.entries(state.fieldErrors).map(([k, errs]) => (
                      <li key={k}>
                        <span className="font-mono">{k}</span>: {errs.join(", ")}
                      </li>
                    ))}
                  </ul>
                )}
            </div>
          </motion.div>
        )}
        {state && state.ok && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <p className="font-semibold">Збережено</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <Card title="Основне">
            <Field label="Назва" error={fieldErrors.name}>
              <input
                name="name"
                aria-label="Назва"
                defaultValue={initial.name}
                required
                className={inputCls}
                placeholder="Nike Air Max 90"
              />
            </Field>

            <Field
              label="Slug"
              hint="Залиш порожнім — згенерую з назви"
              error={fieldErrors.slug}
            >
              <input
                name="slug"
                aria-label="Slug"
                defaultValue={initial.slug}
                className={inputCls}
                placeholder="nike-air-max-90"
              />
            </Field>

            <Field label="Опис" error={fieldErrors.description}>
              <textarea
                name="description"
                aria-label="Опис"
                defaultValue={initial.description}
                required
                rows={6}
                className={`${inputCls} resize-y`}
                placeholder="Детальний опис товару..."
              />
            </Field>
          </Card>

          <Card title="Категоризація">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Бренд" error={fieldErrors.brandId}>
                <select
                  name="brandId"
                  defaultValue={initial.brandId}
                  className={inputCls}
                >
                  <option value="">
                    {brands.length ? "— Оберіть —" : "Список брендів порожній"}
                  </option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Новий бренд"
                hint="Заповни, якщо бренду немає"
                error={fieldErrors.brandName}
              >
                <input
                  name="brandName"
                  aria-label="Новий бренд"
                  className={inputCls}
                  placeholder="Adidas, Nike, Puma..."
                />
              </Field>
              <Field label="Категорія" error={fieldErrors.categoryId}>
                <select
                  name="categoryId"
                  defaultValue={initial.categoryId}
                  className={inputCls}
                >
                  <option value="">
                    {categories.length
                      ? "— Оберіть —"
                      : "Список категорій порожній"}
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Нова категорія"
                hint="Наприклад: Кросівки"
                error={fieldErrors.categoryName}
              >
                <input
                  name="categoryName"
                  aria-label="Нова категорія"
                  className={inputCls}
                  placeholder="Кросівки, Одяг, Аксесуари..."
                />
              </Field>
              <Field label="Стать / аудиторія">
                <select
                  name="gender"
                  defaultValue={initial.gender}
                  className={inputCls}
                >
                  <option value="UNISEX">Унісекс</option>
                  <option value="MEN">Чоловіки</option>
                  <option value="WOMEN">Жінки</option>
                  <option value="KIDS">Діти</option>
                </select>
              </Field>
            </div>
          </Card>

          <Card title="Фото">
            <ImagesEditor images={images} setImages={setImages} />
          </Card>

          <Card title="Варіанти (розмір / колір / залишок)">
            <VariantsEditor variants={variants} setVariants={setVariants} />
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card title="Ціна">
            <Field label="Ціна, ₴" error={fieldErrors.basePrice}>
              <input
                name="basePrice"
                aria-label="Ціна, ₴"
                type="number"
                min={0}
                step={1}
                defaultValue={initial.basePrice || ""}
                required
                className={inputCls}
              />
            </Field>
            <Field
              label="Стара ціна, ₴"
              hint="Для перекреслення (опц.)"
              error={fieldErrors.oldPrice}
            >
              <input
                name="oldPrice"
                aria-label="Стара ціна, ₴"
                type="number"
                min={0}
                step={1}
                defaultValue={initial.oldPrice ?? ""}
                className={inputCls}
              />
            </Field>
          </Card>

          <Card title="Прапорці">
            <Toggle
              name="onSale"
              label="На знижці"
              defaultChecked={initial.onSale}
            />
            <Toggle
              name="isFeatured"
              label="Рекомендований"
              defaultChecked={initial.isFeatured}
            />
            <Toggle
              name="isActive"
              label="Активний (видно в каталозі)"
              defaultChecked={initial.isActive}
            />
          </Card>

          <button
            type="submit"
            disabled={pending}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-accent-on transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Збереження...
              </>
            ) : (
              <>
                <Save size={16} />
                {mode === "create" ? "Створити товар" : "Зберегти зміни"}
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}


const inputCls =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/50 focus:border-accent/60";

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <h2 className="font-display mb-4 text-lg">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string[];
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">
          {label}
        </span>
        {hint && <span className="text-[10px] text-muted/70">{hint}</span>}
      </div>
      {children}
      {error && error.length > 0 && (
        <p className="mt-1 text-[11px] text-red-400">{error.join(", ")}</p>
      )}
    </label>
  );
}

function Toggle({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-surface-2/40 px-3 py-2.5 transition-colors hover:border-accent/30">
      <span className="text-sm">{label}</span>
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(e) => setChecked(e.target.checked)}
        aria-label={label}
        className="sr-only"
      />
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-accent" : "bg-zinc-700"
        }`}
      >
        <motion.span
          layout
          transition={{ duration: 0.2, ease: EASE }}
          className="absolute h-4 w-4 rounded-full bg-white shadow"
          style={{ left: checked ? "1.125rem" : "0.125rem" }}
        />
      </span>
    </label>
  );
}
