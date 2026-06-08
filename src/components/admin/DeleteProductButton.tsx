"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";
import { deleteProductAction } from "@/lib/admin-products";

const EASE = [0.22, 1, 0.36, 1] as const;

export function DeleteProductButton({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const confirm = () => {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("productId", productId);
      await deleteProductAction(fd);
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-red-300 transition-colors hover:bg-red-500/20"
      >
        <Trash2 size={14} />
        Видалити
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => !pending && setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.25, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => !pending && setOpen(false)}
                className="absolute right-4 top-4 rounded-full p-1 text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                aria-label="Закрити"
              >
                <X size={18} />
              </button>

              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                <AlertTriangle size={22} />
              </div>

              <h3 className="font-display mb-2 text-2xl">Видалити товар?</h3>
              <p className="text-sm text-muted">
                <strong className="text-foreground">{productName}</strong> буде
                видалено разом з варіантами і фото. Якщо товар є в історії
                замовлень — він буде деактивований (приховано з каталогу), але
                збережений у замовленнях.
              </p>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={pending}
                  className="flex-1 rounded-full border border-border bg-surface-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors hover:bg-surface"
                >
                  Скасувати
                </button>
                <button
                  type="button"
                  onClick={confirm}
                  disabled={pending}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-red-500 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-600 disabled:opacity-60"
                >
                  {pending ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Видалення
                    </>
                  ) : (
                    <>
                      <Trash2 size={14} /> Так, видалити
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
