"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Loader2, PenLine, Star, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { deleteReview, upsertReview } from "../actions";
import { Stars } from "./DishDetail";
import type { RatingSummary, Review } from "@/lib/reviews";

export default function ReviewsSection({
  menuItemId,
  slug,
  initialReviews,
  summary,
}: {
  menuItemId: string;
  slug: string;
  initialReviews: Review[];
  summary: RatingSummary;
}) {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [ownId, setOwnId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let alive = true;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (alive) {
        setEmail(data.user?.email ?? null);
        setChecked(true);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user?.email ?? null);
      setChecked(true);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Prefill if the logged-in user already reviewed this dish.
  useEffect(() => {
    if (email) refreshOwn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email, menuItemId]);

  function refreshOwn() {
    createClient()
      .from("reviews")
      .select("id,rating,title,body")
      .eq("menu_item_id", menuItemId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setOwnId(data.id);
          setRating(data.rating);
          setTitle(data.title ?? "");
          setBody(data.body ?? "");
        } else {
          setOwnId(null);
        }
      });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await upsertReview({ menuItemId, rating, title, body });
      if (!res.ok) {
        setMsg({ ok: false, text: res.error ?? "Could not save." });
        return;
      }
      setMsg({ ok: true, text: "Review posted. Dhonnobad!" });
      refreshOwn();
      router.refresh();
    });
  }

  function remove(id: string) {
    if (!window.confirm("Delete your review?")) return;
    startTransition(async () => {
      const res = await deleteReview({ id, menuItemId });
      if (!res.ok) {
        setMsg({ ok: false, text: res.error ?? "Delete failed." });
        return;
      }
      setRating(5);
      setTitle("");
      setBody("");
      setOwnId(null);
      router.refresh();
    });
  }

  return (
    <section className="mt-14 grid gap-6 lg:grid-cols-[340px_1fr]">
      {/* summary */}
      <div className="h-fit rounded-2xl border border-cream/10 bg-card p-6">
        <h2 className="font-display text-xl font-bold">Reviews</h2>
        {summary.count > 0 ? (
          <>
            <p className="font-display mt-3 text-5xl font-black">
              {summary.avg.toFixed(1)}
            </p>
            <div className="mt-2">
              <Stars value={summary.avg} />
            </div>
            <p className="mt-1 text-sm text-sand/60">
              {summary.count} verified order{summary.count === 1 ? "" : "s"}
            </p>
            <ul className="mt-4 space-y-2">
              {summary.dist.map((n, i) => (
                <li key={i} className="flex items-center gap-2 text-xs">
                  <span className="w-6 font-bold text-sand/60">{5 - i}★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-night">
                    <div
                      className="h-full rounded-full bg-gold"
                      style={{ width: `${(n / Math.max(1, summary.count)) * 100}%` }}
                    />
                  </div>
                  <span className="w-6 text-right text-sand/60">{n}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 text-sm text-sand/60">
            No reviews yet. Ordered this dish? Tell Kolkata how it was.
          </p>
        )}
      </div>

      {/* list + form */}
      <div>
        <div className="rounded-2xl border border-cream/10 bg-card p-6">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold">
            <PenLine className="h-4 w-4 text-gold" /> Write a review
          </h3>
          {!checked ? (
            <p className="mt-3 text-sm text-sand/60">Checking login…</p>
          ) : !email ? (
            <p className="mt-3 text-sm text-sand/70">
              <Link
                href={`/login?next=/dish/${slug}`}
                className="font-bold text-gold hover:underline"
              >
                Log in
              </Link>{" "}
              to share your take (one review per dish, editable anytime).
            </p>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-3">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setRating(i)}
                    aria-label={`${i} star${i === 1 ? "" : "s"}`}
                    className="transition hover:scale-110"
                  >
                    <Star
                      className={`h-7 w-7 ${i <= rating ? "fill-gold text-gold" : "text-sand/30"}`}
                    />
                  </button>
                ))}
              </div>
              <input
                value={title}
                maxLength={80}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Headline (optional)"
                className="w-full rounded-xl border border-cream/15 bg-night px-4 py-2.5 text-sm outline-none transition placeholder:text-sand/35 focus:border-gold/70"
              />
              <textarea
                value={body}
                maxLength={1000}
                required
                minLength={4}
                rows={3}
                onChange={(e) => setBody(e.target.value)}
                placeholder="How was it? Spice, portion, delivery…"
                className="w-full resize-y rounded-xl border border-cream/15 bg-night px-4 py-2.5 text-sm outline-none transition placeholder:text-sand/35 focus:border-gold/70"
              />
              {msg && (
                <p className={`rounded-xl border px-4 py-2.5 text-sm ${msg.ok ? "border-lime-500/50 bg-lime-500/10 text-lime-700" : "border-chili/50 bg-chili/10 text-chili"}`}>
                  {msg.text}
                </p>
              )}
              <button
                type="submit"
                disabled={pending}
                className="flex items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-bold text-[#221809] transition hover:brightness-110 disabled:opacity-60"
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                Post review
              </button>
            </form>
          )}
        </div>

        <ul className="mt-4 space-y-3">
          {initialReviews.map((r) => (
            <li key={r.id} className="rounded-2xl border border-cream/10 bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <Stars value={r.rating} className="h-3.5 w-3.5" />
                <span className="text-xs text-sand/45">
                  {new Date(r.created_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              {r.title && <p className="mt-2 font-bold">{r.title}</p>}
              <p className="mt-1 text-sm leading-relaxed text-sand/75">{r.body}</p>
              {email && ownId === r.id && (
                <button
                  onClick={() => remove(r.id)}
                  className="mt-2 flex items-center gap-1 text-xs font-semibold text-sand/40 transition hover:text-chili"
                >
                  <Trash2 className="h-3 w-3" /> Delete my review
                </button>
              )}
            </li>
          ))}
          {initialReviews.length === 0 && (
            <li className="rounded-2xl border border-dashed border-cream/15 p-8 text-center text-sm text-sand/55">
              Nothing here yet.
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
