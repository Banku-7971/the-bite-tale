"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Loader2, Smartphone } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatINR, type MenuItem } from "@/lib/dishes";
import { placeOrder } from "./actions";

export default function CheckoutClient({ menu }: { menu: MenuItem[] }) {
  const router = useRouter();
  const { lines, clear } = useCart();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    payment: "cod" as "cod" | "upi",
  });
  const [error, setError] = useState<string | null>(null);

  const byId = useMemo(() => new Map(menu.map((m) => [m.id, m])), [menu]);
  const detailed = lines
    .map((l) => ({ ...l, item: byId.get(l.id) }))
    .filter((l) => l.item);
  const total = detailed.reduce(
    (n, l) => n + l.item!.price_inr * l.qty,
    0
  );
  const delivery = total >= 499 || total === 0 ? 0 : 29;
  const grand = total + delivery;

  function submit() {
    setError(null);
    startTransition(async () => {
      const res = await placeOrder({
        ...form,
        lines: lines.map((l) => ({ id: l.id, qty: l.qty })),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      clear();
      router.push(`/order/success?id=${res.orderId}&total=${res.total}`);
    });
  }

  if (detailed.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 p-12 text-center">
        <p className="font-display text-2xl">Your thali is empty</p>
        <p className="mt-2 text-sm text-sand/60">
          Add something delicious from the shop first.
        </p>
        <a
          href="/shop"
          className="mt-5 inline-block rounded-full bg-gold px-7 py-3 text-sm font-bold text-night transition hover:bg-cream"
        >
          Go to shop
        </a>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-xl border border-white/15 bg-night px-4 py-3 text-sm outline-none transition placeholder:text-sand/35 focus:border-gold/70";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      {/* form */}
      <div className="rounded-2xl border border-white/10 bg-card p-6">
        <h2 className="font-display text-xl font-semibold">Delivery details</h2>
        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/60">
              Name
            </label>
            <input
              className={inputCls}
              value={form.name}
              maxLength={80}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your full name"
              autoComplete="name"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/60">
              Mobile (10-digit)
            </label>
            <input
              className={inputCls}
              value={form.phone}
              maxLength={10}
              inputMode="numeric"
              onChange={(e) =>
                setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })
              }
              placeholder="98765 43210"
              autoComplete="tel"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/60">
              Full address (Kolkata)
            </label>
            <textarea
              className={`${inputCls} min-h-24 resize-y`}
              value={form.address}
              maxLength={500}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Flat, street, landmark, area…"
              autoComplete="street-address"
            />
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/60">
              Pay with
            </span>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { v: "cod", label: "Cash on delivery", icon: Banknote },
                  { v: "upi", label: "UPI on delivery", icon: Smartphone },
                ] as const
              ).map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setForm({ ...form, payment: o.v })}
                  className={`flex items-center gap-2.5 rounded-xl border px-4 py-3.5 text-sm font-semibold transition ${
                    form.payment === o.v
                      ? "border-gold bg-gold/10 text-gold"
                      : "border-white/15 text-sand/70 hover:border-white/30"
                  }`}
                >
                  <o.icon className="h-4.5 w-4.5" /> {o.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {error && (
          <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
            {error}
          </p>
        )}
        <button
          onClick={submit}
          disabled={pending}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-4 font-bold text-night shadow-xl shadow-gold/25 transition hover:bg-cream disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {pending ? "Placing order…" : `Place order · ${formatINR(grand)}`}
        </button>
      </div>

      {/* summary */}
      <div className="h-fit rounded-2xl border border-white/10 bg-card p-6">
        <h2 className="font-display text-xl font-semibold">Order summary</h2>
        <ul className="mt-4 space-y-3">
          {detailed.map((l) => (
            <li key={l.id} className="flex justify-between gap-3 text-sm">
              <span className="text-sand/80">
                <span className="font-bold text-cream">{l.qty}×</span>{" "}
                {l.item!.name}
              </span>
              <span className="whitespace-nowrap font-semibold">
                {formatINR(l.item!.price_inr * l.qty)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm">
          <div className="flex justify-between text-sand/70">
            <span>Subtotal</span>
            <span>{formatINR(total)}</span>
          </div>
          <div className="flex justify-between text-sand/70">
            <span>Delivery</span>
            <span>{delivery === 0 ? "FREE" : formatINR(delivery)}</span>
          </div>
          <div className="flex justify-between pt-1 text-base font-bold">
            <span>Total</span>
            <span className="font-display text-2xl text-gold">
              {formatINR(grand)}
            </span>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-sand/50">
          Free delivery over ₹499. Prices verified on our server at checkout —
          what you see is what you pay.
        </p>
      </div>
    </div>
  );
}
