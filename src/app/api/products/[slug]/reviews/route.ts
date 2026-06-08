import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getReviews, type ReviewSort } from "@/lib/reviews";

const VALID_SORTS: ReviewSort[] = ["newest", "highest", "lowest"];

export async function GET(
  req: Request,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;
  const url = new URL(req.url);
  const sortRaw = url.searchParams.get("sort") ?? "newest";
  const sort: ReviewSort = VALID_SORTS.includes(sortRaw as ReviewSort)
    ? (sortRaw as ReviewSort)
    : "newest";

  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!product) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const reviews = await getReviews(product.id, sort, 50);
  return NextResponse.json({ reviews });
}
