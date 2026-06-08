"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2, Star, User as UserIcon } from "lucide-react";
import type { ReviewListItem, ReviewStats, ReviewSort } from "@/lib/reviews";
import { Link } from "@/i18n/navigation";

const EASE = [0.22, 1, 0.36, 1] as const;

type Props = {
  productId: string;
  productSlug: string;
  initialReviews: ReviewListItem[];
  stats: ReviewStats;
  /** if not null — user has already reviewed */
  userHasReview: boolean;
};

export function ReviewsSection({
  productId,
  productSlug,
  initialReviews,
  stats,
  userHasReview,
}: Props) {
  const t = useTranslations("Reviews");
  const { data: session, status: authStatus } = useSession();
  const router = useRouter();
  const [reviews, setReviews] = useState(initialReviews);
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [sortLoading, setSortLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(userHasReview);
  const [statsState, setStatsState] = useState(stats);

  async function changeSort(s: ReviewSort) {
    setSort(s);
    setSortLoading(true);
    try {
      const res = await fetch(
        `/api/products/${productSlug}/reviews?sort=${s}`,
      );
      if (res.ok) {
        const data = (await res.json()) as { reviews: ReviewListItem[] };
        setReviews(
          data.reviews.map((r) => ({ ...r, createdAt: new Date(r.createdAt) })),
        );
      }
    } finally {
      setSortLoading(false);
    }
  }

  function onSubmitted(newReview: ReviewListItem) {
    setReviews((cur) => [newReview, ...cur]);
    setHasReviewed(true);
    setShowForm(false);
    // Optimistic stat update
    setStatsState((s) => {
      const total = s.total + 1;
      const weighted = s.average * s.total + newReview.rating;
      const distribution = [...s.distribution] as typeof s.distribution;
      distribution[newReview.rating - 1]++;
      return { total, average: weighted / total, distribution };
    });
    router.refresh();
  }

  const canReview = !!session?.user && !hasReviewed;
  const isAuthed = !!session?.user;

  return (
    <section className="mt-16 border-t border-border pt-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            — {t("title")}
          </span>
          <h2 className="font-display mt-2 text-4xl sm:text-5xl">
            {t("title")}
          </h2>
        </div>
        {!showForm && canReview && (
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-accent-foreground transition-transform hover:scale-[1.03] active:scale-[0.97]"
          >
            <Star size={14} /> {t("writeReview")}
          </button>
        )}
      </div>

      {/* Stats panel */}
      <div className="grid gap-6 rounded-2xl border border-border bg-surface p-6 sm:p-8 lg:grid-cols-[1fr_2fr]">
        <div className="flex flex-col items-start gap-2 sm:items-center sm:text-center lg:items-start lg:text-left">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            {t("averageRating")}
          </span>
          <div className="flex items-center gap-3">
            <span className="font-display text-6xl leading-none">
              {statsState.average.toFixed(1)}
            </span>
            <StarsDisplay value={statsState.average} size={20} />
          </div>
          <p className="text-sm text-muted">
            {t("count", { count: statsState.total })}
          </p>
        </div>

        {/* Distribution bars */}
        <div className="space-y-1.5">
          {[5, 4, 3, 2, 1].map((n) => {
            const c = statsState.distribution[n - 1];
            const pct =
              statsState.total > 0 ? (c / statsState.total) * 100 : 0;
            return (
              <div key={n} className="flex items-center gap-3 text-xs">
                <span className="flex w-10 shrink-0 items-center gap-1 text-muted">
                  {n}{" "}
                  <Star size={10} className="fill-accent text-accent" />
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.7, ease: EASE }}
                    className="h-full rounded-full bg-accent"
                  />
                </div>
                <span className="w-10 shrink-0 text-right tabular-nums text-muted">
                  {c}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Form / sign-in CTA */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="mt-6">
              <ReviewForm
                productId={productId}
                authorName={session?.user?.name ?? ""}
                authorImage={session?.user?.image ?? null}
                onCancel={() => setShowForm(false)}
                onSubmitted={onSubmitted}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!showForm && !isAuthed && authStatus !== "loading" && (
        <Link
          href="/account/signin"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl border border-border bg-surface px-5 py-3 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground"
        >
          <Star size={16} className="text-accent" /> {t("signInToReview")}
        </Link>
      )}

      {!showForm && isAuthed && hasReviewed && (
        <p className="mt-6 inline-flex items-center gap-2 rounded-2xl border border-border bg-surface px-5 py-3 text-sm text-muted">
          ✓ {t("alreadyReviewed")}
        </p>
      )}

      {/* Sort + list */}
      <div className="mt-10">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-xl">
            {t("count", { count: statsState.total })}
          </h3>

          {statsState.total > 0 && (
            <div className="flex items-center gap-1 rounded-full border border-border bg-surface p-1">
              <SortChip
                active={sort === "newest"}
                onClick={() => changeSort("newest")}
                label={t("sortNewest")}
              />
              <SortChip
                active={sort === "highest"}
                onClick={() => changeSort("highest")}
                label={t("sortHighest")}
              />
              <SortChip
                active={sort === "lowest"}
                onClick={() => changeSort("lowest")}
                label={t("sortLowest")}
              />
            </div>
          )}
        </div>

        {sortLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={20} className="animate-spin text-accent" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center">
            <Star size={28} className="mx-auto mb-3 text-accent" />
            <p className="font-display text-2xl">{t("empty")}</p>
          </div>
        ) : (
          <ul className="space-y-4">
            <AnimatePresence initial={false}>
              {reviews.map((r, i) => (
                <motion.li
                  key={r.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: Math.min(i * 0.03, 0.2),
                    ease: EASE,
                  }}
                >
                  <ReviewCard review={r} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </section>
  );
}

function ReviewForm({
  productId,
  authorName,
  authorImage,
  onCancel,
  onSubmitted,
}: {
  productId: string;
  authorName: string;
  authorImage: string | null;
  onCancel: () => void;
  onSubmitted: (r: ReviewListItem) => void;
}) {
  const t = useTranslations("Reviews");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (rating === 0) {
      setError(t("ratingRequired"));
      return;
    }
    if (body.trim().length < 2) {
      setError(t("bodyRequired"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating,
          title: title.trim() || undefined,
          body: body.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? data.error ?? "Помилка");
        setSubmitting(false);
        return;
      }
      onSubmitted({
        id: data.id,
        rating,
        title: title.trim() || null,
        body: body.trim(),
        createdAt: new Date(),
        author: { name: authorName, image: authorImage },
      });
    } catch (e) {
      console.error(e);
      setError("Помилка мережі");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-border bg-surface p-6"
    >
      <h3 className="font-display text-2xl">{t("writeReview")}</h3>

      {/* Rating */}
      <div className="mt-5">
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
          {t("yourRating")}
        </label>
        <div
          className="mt-2 flex items-center gap-1"
          onMouseLeave={() => setHover(0)}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              className="rounded-full p-1 transition-transform hover:scale-110"
              aria-label={`${n} stars`}
            >
              <Star
                size={28}
                strokeWidth={1.8}
                className={
                  n <= (hover || rating)
                    ? "fill-accent text-accent"
                    : "text-muted"
                }
              />
            </button>
          ))}
        </div>
      </div>

      {/* Title */}
      <div className="mt-5">
        <input
          type="text"
          aria-label={t("titlePlaceholder")}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("titlePlaceholder")}
          maxLength={120}
          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition-colors focus:border-accent"
        />
      </div>

      {/* Body */}
      <div className="mt-3">
        <textarea
          aria-label={t("bodyPlaceholder")}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={t("bodyPlaceholder")}
          rows={4}
          maxLength={2000}
          className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition-colors focus:border-accent"
        />
      </div>

      {error && (
        <p className="mt-3 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      {/* Actions */}
      <div className="mt-5 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-full px-5 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          {t("cancel")}
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-2.5 text-sm font-bold uppercase tracking-wider text-accent-foreground transition-transform hover:scale-[1.03] active:scale-[0.97] disabled:opacity-70"
        >
          {submitting && <Loader2 size={14} className="animate-spin" />}
          {submitting ? t("publishing") : t("publish")}
        </button>
      </div>
    </form>
  );
}

function ReviewCard({ review }: { review: ReviewListItem }) {
  const locale = useLocale();
  const t = useTranslations("Reviews");
  const date = new Date(review.createdAt).toLocaleDateString(
    locale === "uk" ? "uk-UA" : "en-US",
    { day: "2-digit", month: "short", year: "numeric" },
  );

  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <header className="flex items-start gap-3">
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-border bg-surface-2">
          {review.author.image ? (
            <Image
              src={review.author.image}
              alt={review.author.name ?? "User"}
              fill
              sizes="40px"
              className="object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-muted">
              <UserIcon size={16} />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">
              {review.author.name ?? t("anonymous")}
            </p>
            <span className="text-xs text-muted">{date}</span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <StarsDisplay value={review.rating} size={14} />
          </div>
        </div>
      </header>

      {review.title && (
        <h4 className="mt-3 font-semibold leading-tight">{review.title}</h4>
      )}
      {review.body && (
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {review.body}
        </p>
      )}
    </article>
  );
}

function SortChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
        active
          ? "bg-foreground text-background"
          : "text-muted hover:bg-surface-2 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

export function StarsDisplay({
  value,
  size = 16,
}: {
  value: number;
  size?: number;
}) {
  return (
    <span className="relative inline-flex">
      <span className="flex">
        {[0, 1, 2, 3, 4].map((i) => (
          <Star
            key={i}
            size={size}
            strokeWidth={1.8}
            className="text-muted"
          />
        ))}
      </span>
      <span
        className="absolute inset-y-0 left-0 flex overflow-hidden"
        style={{ width: `${Math.min(100, (value / 5) * 100)}%` }}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <Star
            key={i}
            size={size}
            strokeWidth={1.8}
            className="fill-accent text-accent"
          />
        ))}
      </span>
    </span>
  );
}
