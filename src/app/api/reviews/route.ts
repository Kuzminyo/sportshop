import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createReview, ReviewError } from "@/lib/reviews";

const schema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  body: z.string().min(2).max(2000),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_FAILED", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const review = await createReview({
      userId: session.user.id,
      ...parsed.data,
    });
    return NextResponse.json({ ok: true, id: review.id });
  } catch (e) {
    if (e instanceof ReviewError) {
      return NextResponse.json(
        { error: e.code, message: e.message },
        { status: e.code === "ALREADY_REVIEWED" ? 409 : 400 },
      );
    }
    console.error("[reviews] failed:", e);
    return NextResponse.json({ error: "INTERNAL" }, { status: 500 });
  }
}
