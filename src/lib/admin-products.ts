"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  type ParsedPayload,
  parseFormData,
  flattenZodErrors,
  makeSku,
} from "./admin-products-parse";

export type { ProductFormValues } from "./admin-products-parse";

async function assertAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    throw new Error("Forbidden");
  }
  return session;
}

const CYRILLIC_MAP: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", ґ: "g", д: "d", е: "e", є: "ie",
  ж: "zh", з: "z", и: "y", і: "i", ї: "i", й: "i", к: "k", л: "l",
  м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ы: "y",
  ь: "", ъ: "", э: "e", ю: "iu", я: "ia", ё: "e",
};

export async function slugify(input: string): Promise<string> {
  if (!input) return "";
  const lowered = input.toLowerCase().trim();
  const transliterated = Array.from(lowered)
    .map((ch) => CYRILLIC_MAP[ch] ?? ch)
    .join("");
  return transliterated
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

async function ensureUniqueSlug(base: string, ignoreId?: string): Promise<string> {
  const seed = base || `product-${Date.now()}`;
  let slug = seed;
  let suffix = 1;
  while (true) {
    const existing = await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!existing || existing.id === ignoreId) return slug;
    suffix += 1;
    slug = `${seed}-${suffix}`;
  }
}

export async function getBrandsAndCategories() {
  await assertAdmin();
  const [brands, categories] = await Promise.all([
    prisma.brand.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);
  return { brands, categories };
}

export async function getProductForEdit(slug: string) {
  await assertAdmin();
  return prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { createdAt: "asc" } },
    },
  });
}


async function getOrCreateBrandId(payload: ParsedPayload): Promise<string> {
  const name = payload.brandName?.trim();
  if (!name) return payload.brandId ?? "";

  const slug = (await slugify(name)) || `brand-${Date.now()}`;
  const existing = await prisma.brand.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existing) return existing.id;

  const brand = await prisma.brand.create({
    data: {
      name,
      slug,
      description: payload.brandDescription?.trim() || null,
    },
    select: { id: true },
  });
  return brand.id;
}

async function getOrCreateCategoryId(payload: ParsedPayload): Promise<string> {
  const name = payload.categoryName?.trim();
  if (!name) return payload.categoryId ?? "";

  const slug = (await slugify(name)) || `category-${Date.now()}`;
  const existing = await prisma.category.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existing) return existing.id;

  const maxSort = await prisma.category.aggregate({
    _max: { sortOrder: true },
  });
  const category = await prisma.category.create({
    data: {
      name,
      slug,
      description: payload.categoryDescription?.trim() || null,
      sortOrder: (maxSort._max.sortOrder ?? 0) + 10,
    },
    select: { id: true },
  });
  return category.id;
}

export type ActionState =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

async function parseFormDataSafe(
  formData: FormData,
): Promise<{ ok: true; payload: ParsedPayload } | { ok: false; state: ActionState }> {
  try {
    const payload = await parseFormData(formData);
    return { ok: true, payload };
  } catch (e) {
    if (e instanceof z.ZodError) {
      return { ok: false, state: { ok: false, error: "Перевірте поля форми", fieldErrors: flattenZodErrors(e) } };
    }
    if (e instanceof Error) {
      return { ok: false, state: { ok: false, error: e.message } };
    }
    throw e;
  }
}

export async function createProductAction(
  _prev: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const result = await parseFormDataSafe(formData);
  if (!result.ok) return result.state;
  const payload = result.payload;

  const baseSlug = payload.slug
    ? await slugify(payload.slug)
    : await slugify(payload.name);
  const slug = await ensureUniqueSlug(baseSlug);
  const [brandId, categoryId] = await Promise.all([
    getOrCreateBrandId(payload),
    getOrCreateCategoryId(payload),
  ]);

  let createdSlug: string;
  try {
    const product = await prisma.product.create({
      data: {
        name: payload.name,
        slug,
        description: payload.description,
        gender: payload.gender,
        brandId,
        categoryId,
        basePrice: payload.basePrice,
        oldPrice: payload.oldPrice ?? null,
        onSale: payload.onSale,
        isActive: payload.isActive,
        isFeatured: payload.isFeatured,
        images: {
          create: payload.images.map((img, i) => ({
            url: img.url,
            alt: img.alt || payload.name,
            sortOrder: i,
          })),
        },
        variants: {
          create: payload.variants.map((v) => ({
            sku: makeSku(slug, v.size, v.color),
            size: v.size,
            color: v.color,
            colorHex: v.colorHex || null,
            price: v.price ?? null,
            stock: v.stock,
          })),
        },
      },
      select: { slug: true },
    });
    createdSlug = product.slug;
  } catch (e) {
    console.error("[admin] createProduct failed:", e);
    return { ok: false, error: "Не вдалося створити товар" };
  }

  revalidatePath("/admin/products");
  revalidatePath("/catalog");
  redirect(`/admin/products/${createdSlug}/edit?created=1`);
}

export async function updateProductAction(
  _prev: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();
  const productId = String(formData.get("productId") ?? "");
  if (!productId) return { ok: false, error: "productId is required" };

  const result = await parseFormDataSafe(formData);
  if (!result.ok) return result.state;
  const payload = result.payload;

  const existing = await prisma.product.findUnique({
    where: { id: productId },
    select: { slug: true },
  });
  if (!existing) return { ok: false, error: "Товар не знайдено" };
  const [brandId, categoryId] = await Promise.all([
    getOrCreateBrandId(payload),
    getOrCreateCategoryId(payload),
  ]);

  // Slug: if user explicitly provided a new one — re-slugify and dedupe; else keep
  let nextSlug = existing.slug;
  const providedSlug = payload.slug?.trim();
  if (providedSlug && providedSlug !== existing.slug) {
    const slugBase = await slugify(providedSlug);
    if (slugBase && slugBase !== existing.slug) {
      nextSlug = await ensureUniqueSlug(slugBase, productId);
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: productId },
        data: {
          name: payload.name,
          slug: nextSlug,
          description: payload.description,
          gender: payload.gender,
          brandId,
          categoryId,
          basePrice: payload.basePrice,
          oldPrice: payload.oldPrice ?? null,
          onSale: payload.onSale,
          isActive: payload.isActive,
          isFeatured: payload.isFeatured,
        },
      });

      // Images: wipe + recreate (simplest, fine for typical product image counts)
      await tx.productImage.deleteMany({ where: { productId } });
      if (payload.images.length > 0) {
        await tx.productImage.createMany({
          data: payload.images.map((img, i) => ({
            productId,
            url: img.url,
            alt: img.alt || payload.name,
            sortOrder: i,
          })),
        });
      }

      // Variants: smart diff — keep existing (preserving SKU + stock + cart/order links),
      // create new, delete ones the user removed.
      const existingVariants = await tx.productVariant.findMany({
        where: { productId },
        select: { id: true },
      });
      const incomingIds = new Set(
        payload.variants.map((v) => v.id).filter(Boolean) as string[],
      );
      const toDelete = existingVariants
        .filter((v) => !incomingIds.has(v.id))
        .map((v) => v.id);

      if (toDelete.length > 0) {
        const stillUsed = await tx.orderItem.findFirst({
          where: { variantId: { in: toDelete } },
          select: { id: true },
        });
        if (stillUsed) {
          throw new Error(
            "Деякі варіанти вже в замовленнях — їх не можна видалити",
          );
        }
        await tx.cartItem.deleteMany({
          where: { variantId: { in: toDelete } },
        });
        await tx.productVariant.deleteMany({ where: { id: { in: toDelete } } });
      }

      for (const v of payload.variants) {
        if (v.id) {
          await tx.productVariant.update({
            where: { id: v.id },
            data: {
              size: v.size,
              color: v.color,
              colorHex: v.colorHex || null,
              price: v.price ?? null,
              stock: v.stock,
            },
          });
        } else {
          await tx.productVariant.create({
            data: {
              productId,
              sku: makeSku(nextSlug, v.size, v.color),
              size: v.size,
              color: v.color,
              colorHex: v.colorHex || null,
              price: v.price ?? null,
              stock: v.stock,
            },
          });
        }
      }
    });
  } catch (e) {
    console.error("[admin] updateProduct failed:", e);
    const msg = e instanceof Error ? e.message : "Не вдалося оновити товар";
    return { ok: false, error: msg };
  }

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${nextSlug}/edit`);
  revalidatePath(`/product/${nextSlug}`);
  revalidatePath("/catalog");

  if (nextSlug !== existing.slug) {
    redirect(`/admin/products/${nextSlug}/edit?updated=1`);
  }
  return { ok: true };
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  await assertAdmin();
  const productId = String(formData.get("productId") ?? "");
  if (!productId) return;

  // Check if any variant is referenced in orders — if so, soft-delete (deactivate)
  const variants = await prisma.productVariant.findMany({
    where: { productId },
    select: { id: true },
  });
  const variantIds = variants.map((v) => v.id);
  const usedInOrders = variantIds.length
    ? await prisma.orderItem.findFirst({
        where: { variantId: { in: variantIds } },
        select: { id: true },
      })
    : null;

  if (usedInOrders) {
    // Soft delete: just deactivate so history is preserved
    await prisma.product.update({
      where: { id: productId },
      data: { isActive: false },
    });
  } else {
    // Hard delete (cascade removes images + variants + reviews)
    await prisma.product.delete({ where: { id: productId } });
  }

  revalidatePath("/admin/products");
  revalidatePath("/catalog");
  redirect("/admin/products");
}

