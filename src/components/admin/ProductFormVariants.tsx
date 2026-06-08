"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";

export type VariantDraft = {
  id?: string;
  size: string;
  color: string;
  colorHex: string;
  price: string;
  stock: string;
};

const EASE = [0.22, 1, 0.36, 1] as const;
const inputCls =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/50 focus:border-accent/60";

export function VariantsEditor({
  variants,
  setVariants,
}: {
  variants: VariantDraft[];
  setVariants: (v: VariantDraft[]) => void;
}) {
  const update = (i: number, patch: Partial<VariantDraft>) => {
    const next = [...variants];
    next[i] = { ...next[i], ...patch };
    setVariants(next);
  };
  const add = () =>
    setVariants([
      ...variants,
      { size: "", color: "", colorHex: "", price: "", stock: "0" },
    ]);
  const remove = (i: number) =>
    setVariants(variants.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-3">
      <div className="hidden grid-cols-12 gap-2 px-3 text-[10px] font-bold uppercase tracking-wider text-muted sm:grid">
        <div className="col-span-2">Розмір</div>
        <div className="col-span-3">Колір</div>
        <div className="col-span-2">Hex</div>
        <div className="col-span-2">Ціна (опц.)</div>
        <div className="col-span-2">Залишок</div>
        <div className="col-span-1" />
      </div>

      <AnimatePresence initial={false}>
        {variants.map((v, i) => (
          <motion.div
            key={v.id ?? `new-${i}`}
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="rounded-xl border border-border bg-surface-2/40 p-3">
              {v.id && <input type="hidden" name="variant_id" value={v.id} />}
              {!v.id && <input type="hidden" name="variant_id" value="" />}

              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-6 sm:col-span-2">
                  <input
                    name="variant_size"
                    aria-label="Розмір варіанту"
                    value={v.size}
                    onChange={(e) => update(i, { size: e.target.value })}
                    placeholder="42 / M / L"
                    required
                    className={inputCls}
                  />
                </div>
                <div className="col-span-6 sm:col-span-3">
                  <input
                    name="variant_color"
                    aria-label="Колір варіанту"
                    value={v.color}
                    onChange={(e) => update(i, { color: e.target.value })}
                    placeholder="Чорний"
                    required
                    className={inputCls}
                  />
                </div>
                <div className="col-span-6 sm:col-span-2">
                  <div className="flex items-center gap-2">
                    <input
                      name="variant_colorHex"
                      aria-label="Hex колір варіанту"
                      value={v.colorHex}
                      onChange={(e) =>
                        update(i, { colorHex: e.target.value })
                      }
                      placeholder="#000000"
                      className={`${inputCls} font-mono text-xs`}
                    />
                    {v.colorHex && /^#[0-9a-fA-F]{6}$/.test(v.colorHex) && (
                      <span
                        className="h-7 w-7 shrink-0 rounded border border-border"
                        style={{ background: v.colorHex }}
                      />
                    )}
                  </div>
                </div>
                <div className="col-span-6 sm:col-span-2">
                  <input
                    name="variant_price"
                    aria-label="Ціна варіанту"
                    type="number"
                    min={0}
                    value={v.price}
                    onChange={(e) => update(i, { price: e.target.value })}
                    placeholder="—"
                    className={inputCls}
                  />
                </div>
                <div className="col-span-10 sm:col-span-2">
                  <input
                    name="variant_stock"
                    aria-label="Залишок варіанту"
                    type="number"
                    min={0}
                    value={v.stock}
                    onChange={(e) => update(i, { stock: e.target.value })}
                    required
                    className={inputCls}
                  />
                </div>
                <div className="col-span-2 sm:col-span-1 flex items-start justify-end">
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    disabled={variants.length === 1}
                    className="rounded-lg border border-border bg-surface p-2 text-muted transition-colors hover:border-red-500/40 hover:text-red-400 disabled:opacity-40"
                    aria-label="Видалити варіант"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      <button
        type="button"
        onClick={add}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-2/20 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:border-accent/40 hover:text-accent"
      >
        <Plus size={14} />
        Додати варіант
      </button>
    </div>
  );
}
