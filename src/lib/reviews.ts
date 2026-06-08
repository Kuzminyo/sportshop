import { prisma } from "@/lib/prisma";

export type ReviewSort = "newest" | "highest" | "lowest";

export type ReviewListItem = {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  createdAt: Date;
  author: {
    name: string | null;
    image: string | null;
  };
};

export type ReviewStats = {
  total: number;
  average: number;
  /** counts[i] = # of reviews with rating (i+1) — index 0 is 1-star, index 4 is 5-star */
  distribution: [number, number, number, number, number];
};

export async function getReviews(
  productId: string,
  sort: ReviewSort = "newest",
  take = 10,
): Promise<ReviewListItem[]> {
  const orderBy =
    sort === "highest"
      ? [{ rating: "desc" as const }, { createdAt: "desc" as const }]
      : sort === "lowest"
        ? [{ rating: "asc" as const }, { createdAt: "desc" as const }]
        : [{ createdAt: "desc" as const }];

  const items = await prisma.review.findMany({
    where: { productId },
    orderBy,
    take,
    include: {
      user: { select: { name: true, image: true } },
    },
  });

  return items.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    createdAt: r.createdAt,
    author: { name: r.user.name, image: r.user.image },
  }));
}

export async function getReviewStats(productId: string): Promise<ReviewStats> {
  const grouped = await prisma.review.groupBy({
    by: ["rating"],
    where: { productId },
    _count: { _all: true },
  });

  const dist: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  let total = 0;
  let weighted = 0;
  for (const g of grouped) {
    const idx = Math.max(0, Math.min(4, g.rating - 1));
    dist[idx] = g._count._all;
    total += g._count._all;
    weighted += g.rating * g._count._all;
  }
  return {
    total,
    average: total > 0 ? weighted / total : 0,
    distribution: dist,
  };
}

export async function userReviewFor(userId: string, productId: string) {
  return prisma.review.findUnique({
    where: { productId_userId: { productId, userId } },
  });
}

export class ReviewError extends Error {
  constructor(
    public code:
      | "UNAUTHORIZED"
      | "PRODUCT_NOT_FOUND"
      | "ALREADY_REVIEWED"
      | "INVALID_RATING"
      | "INVALID_BODY",
    message: string,
  ) {
    super(message);
  }
}

/**
 * Create a review + recompute Product.rating / reviewCount in one transaction.
 */
export async function createReview(input: {
  userId: string;
  productId: string;
  rating: number;
  title?: string;
  body: string;
}) {
  if (input.rating < 1 || input.rating > 5 || !Number.isInteger(input.rating)) {
    throw new ReviewError("INVALID_RATING", "Оцінка має бути від 1 до 5");
  }
  if (!input.body || input.body.trim().length < 2) {
    throw new ReviewError(
      "INVALID_BODY",
      "Напишіть кілька слів про товар",
    );
  }

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: input.productId },
      select: { id: true },
    });
    if (!product) {
      throw new ReviewError("PRODUCT_NOT_FOUND", "Товар не знайдено");
    }

    const existing = await tx.review.findUnique({
      where: {
        productId_userId: {
          productId: input.productId,
          userId: input.userId,
        },
      },
    });
    if (existing) {
      throw new ReviewError(
        "ALREADY_REVIEWED",
        "Ви вже залишили відгук на цей товар",
      );
    }

    const review = await tx.review.create({
      data: {
        productId: input.productId,
        userId: input.userId,
        rating: input.rating,
        title: input.title?.trim() || null,
        body: input.body.trim(),
      },
    });

    // Recompute aggregate
    const agg = await tx.review.aggregate({
      where: { productId: input.productId },
      _avg: { rating: true },
      _count: { _all: true },
    });

    await tx.product.update({
      where: { id: input.productId },
      data: {
        rating: agg._avg.rating ?? 0,
        reviewCount: agg._count._all,
      },
    });

    return review;
  });
}
