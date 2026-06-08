"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ImagePlus, Trash2 } from "lucide-react";

export type ImageDraft = { url: string; alt: string; previewUrl?: string; fileName?: string };

const EASE = [0.22, 1, 0.36, 1] as const;
const inputCls =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/50 focus:border-accent/60";

export function ImagesEditor({
  images,
  setImages,
}: {
  images: ImageDraft[];
  setImages: (v: ImageDraft[]) => void;
}) {
  const update = (i: number, patch: Partial<ImageDraft>) => {
    const next = [...images];
    next[i] = { ...next[i], ...patch };
    setImages(next);
  };
  const add = () => setImages([...images, { url: "", alt: "" }]);
  const remove = (i: number) =>
    setImages(images.filter((_, idx) => idx !== i));
  const chooseFile = (i: number, file: File | undefined) => {
    if (!file) return;
    update(i, {
      previewUrl: URL.createObjectURL(file),
      fileName: file.name,
    });
  };

  return (
    <div className="space-y-3">
      <AnimatePresence initial={false}>
        {images.map((img, i) => (
          <motion.div
            key={i}
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-2/40 p-3">
              <ImagePreview url={img.previewUrl || img.url} />
              <div className="flex-1 space-y-2">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-surface px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:border-accent/40 hover:text-accent">
                  <ImagePlus size={14} />
                  {img.fileName ? img.fileName : "Завантажити файл"}
                  <input
                    name="image_file"
                    type="file"
                    aria-label="Завантажити зображення"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    onChange={(e) => chooseFile(i, e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>
                <input
                  name="image_url"
                  aria-label="URL зображення"
                  value={img.url}
                  onChange={(e) => update(i, { url: e.target.value })}
                  placeholder="Або URL: https://..."
                  className={inputCls}
                />
                <input
                  name="image_alt"
                  aria-label="Alt-текст"
                  value={img.alt}
                  onChange={(e) => update(i, { alt: e.target.value })}
                  placeholder="Alt-текст (опц.)"
                  className={`${inputCls} text-xs`}
                />
              </div>
              <button
                type="button"
                onClick={() => remove(i)}
                disabled={images.length === 1}
                className="rounded-lg border border-border bg-surface p-2 text-muted transition-colors hover:border-red-500/40 hover:text-red-400 disabled:opacity-40"
                aria-label="Видалити"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      <button
        type="button"
        onClick={add}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-2/20 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:border-accent/40 hover:text-accent"
      >
        <ImagePlus size={14} />
        Додати фото
      </button>
    </div>
  );
}

function ImagePreview({ url }: { url: string }) {
  const safe = useMemo(() => {
    try {
      if (!url) return null;
      if (url.startsWith("/") || url.startsWith("blob:")) return url;
      const u = new URL(url);
      if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      return u.toString();
    } catch {
      return null;
    }
  }, [url]);

  return (
    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-zinc-900">
      {safe ? (
        // Use plain img to avoid Next/Image remote-pattern errors for arbitrary URLs
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safe}
          alt=""
          className="h-full w-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted">
          <ImagePlus size={20} />
        </div>
      )}
    </div>
  );
}
