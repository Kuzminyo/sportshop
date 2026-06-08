"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

export const PRODUCT_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "products");
export const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
export const IMAGE_EXTENSIONS = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
  ["image/avif", "avif"],
]);

export function isImageRef(value: string): boolean {
  if (value.startsWith("/uploads/") || value.startsWith("/hero-")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isUploadFile(value: FormDataEntryValue | undefined): value is File {
  return typeof File !== "undefined" && value instanceof File && value.size > 0;
}

export function normalizeColorHex(value: FormDataEntryValue | undefined): string | undefined {
  const raw = String(value ?? "").trim();
  if (!raw) return undefined;
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw}`;
  return undefined;
}

export async function saveProductImageFile(file: File): Promise<string> {
  const ext = IMAGE_EXTENSIONS.get(file.type);
  if (!ext) {
    throw new Error("Only JPEG, PNG, WebP, GIF or AVIF images are allowed");
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Image file is too large. Maximum size is 8 MB");
  }

  await mkdir(PRODUCT_UPLOAD_DIR, { recursive: true });
  const filename = `${Date.now()}-${randomUUID()}.${ext}`;
  const destination = path.join(PRODUCT_UPLOAD_DIR, filename);
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(destination, bytes);

  return `/uploads/products/${filename}`;
}

const ImageSchema = z.object({
  url: z.string().refine(isImageRef, "Невірний URL або шлях до фото"),
  alt: z.string().max(200).optional().or(z.literal("")),
});

const VariantSchema = z.object({
  id: z.string().optional(),
  size: z.string().min(1, "Розмір обов'язковий").max(40),
  color: z.string().min(1, "Колір обов'язковий").max(40),
  colorHex: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Hex має бути виду #RRGGBB")
    .optional()
    .or(z.literal("")),
  price: z.coerce.number().int().nonnegative().optional().nullable(),
  stock: z.coerce.number().int().nonnegative().default(0),
});

export const ProductBaseSchema = z
  .object({
    name: z.string().min(2, "Мінімум 2 символи").max(160),
    slug: z.string().max(120).optional().or(z.literal("")),
    description: z.string().min(10, "Мінімум 10 символів").max(8000),
    gender: z.enum(["MEN", "WOMEN", "UNISEX", "KIDS"]).default("UNISEX"),
    brandId: z.string().optional().or(z.literal("")),
    brandName: z.string().max(120).optional().or(z.literal("")),
    brandDescription: z.string().max(1000).optional().or(z.literal("")),
    categoryId: z.string().optional().or(z.literal("")),
    categoryName: z.string().max(120).optional().or(z.literal("")),
    categoryDescription: z.string().max(1000).optional().or(z.literal("")),
    basePrice: z.coerce.number().int().positive("Ціна > 0"),
    oldPrice: z.coerce.number().int().positive().optional().nullable(),
    onSale: z.coerce.boolean().default(false),
    isActive: z.coerce.boolean().default(true),
    isFeatured: z.coerce.boolean().default(false),
    images: z.array(ImageSchema),
    variants: z.array(VariantSchema).min(1, "Додайте хоча б один варіант"),
  })
  .superRefine((data, ctx) => {
    if (!data.brandId?.trim() && !data.brandName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["brandId"],
        message: "Оберіть бренд або створіть новий",
      });
    }
    if (!data.categoryId?.trim() && !data.categoryName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["categoryId"],
        message: "Оберіть категорію або створіть нову",
      });
    }
  });

export type ProductFormValues = z.input<typeof ProductBaseSchema>;
export type ParsedPayload = z.infer<typeof ProductBaseSchema>;

export async function parseFormData(formData: FormData): Promise<ParsedPayload> {
  const raw = {
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    description: String(formData.get("description") ?? ""),
    gender: String(formData.get("gender") ?? "UNISEX"),
    brandId: String(formData.get("brandId") ?? ""),
    brandName: String(formData.get("brandName") ?? ""),
    brandDescription: String(formData.get("brandDescription") ?? ""),
    categoryId: String(formData.get("categoryId") ?? ""),
    categoryName: String(formData.get("categoryName") ?? ""),
    categoryDescription: String(formData.get("categoryDescription") ?? ""),
    basePrice: String(formData.get("basePrice") ?? "0"),
    oldPrice:
      formData.get("oldPrice") && String(formData.get("oldPrice")) !== ""
        ? String(formData.get("oldPrice"))
        : undefined,
    onSale: formData.get("onSale") === "on" || formData.get("onSale") === "true",
    isActive:
      formData.get("isActive") === "on" || formData.get("isActive") === "true",
    isFeatured:
      formData.get("isFeatured") === "on" ||
      formData.get("isFeatured") === "true",
    images: [] as { url: string; alt?: string }[],
    variants: [] as ParsedPayload["variants"],
  };

  const imageUrls = formData.getAll("image_url");
  const imageFiles = formData.getAll("image_file");
  const imageAlts = formData.getAll("image_alt");
  for (let i = 0; i < Math.max(imageUrls.length, imageFiles.length); i += 1) {
    const file = imageFiles[i];
    const uploadedUrl = isUploadFile(file) ? await saveProductImageFile(file) : "";
    const u = uploadedUrl || String(imageUrls[i] ?? "").trim();
    if (!u) continue;
    raw.images.push({
      url: u,
      alt: String(imageAlts[i] ?? "").trim() || undefined,
    });
  }

  const ids = formData.getAll("variant_id");
  const sizes = formData.getAll("variant_size");
  const colors = formData.getAll("variant_color");
  const hexes = formData.getAll("variant_colorHex");
  const prices = formData.getAll("variant_price");
  const stocks = formData.getAll("variant_stock");

  sizes.forEach((size, i) => {
    const s = String(size).trim();
    const c = String(colors[i] ?? "").trim();
    if (!s || !c) return;
    const priceRaw = String(prices[i] ?? "").trim();
    raw.variants.push({
      id: String(ids[i] ?? "") || undefined,
      size: s,
      color: c,
      colorHex: normalizeColorHex(hexes[i]),
      price: priceRaw ? Number(priceRaw) : undefined,
      stock: Number(stocks[i] ?? 0) || 0,
    });
  });

  return ProductBaseSchema.parse(raw);
}

export function makeSku(productSlug: string, size: string, color: string): string {
  const random = Math.random().toString(36).slice(2, 7).toUpperCase();
  const clean = (s: string) =>
    s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  return `${productSlug.toUpperCase().slice(0, 12)}-${clean(size)}-${clean(color)}-${random}`;
}

export function flattenZodErrors(err: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = [];
    out[key].push(issue.message);
  }
  return out;
}
