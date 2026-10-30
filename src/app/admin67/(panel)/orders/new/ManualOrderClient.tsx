"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Loader2, Minus, Plus, Search, Smartphone } from "lucide-react";
import { formatINR, type Category, type MenuItem } from "@/lib/dishes";
import { createManualOrder } from "../actions";

export default function ManualOrderClient({
  items,
  cats,
}: {
  items: MenuItem[];
  cats: Category[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [form, setForm] = useState({ name: "", phone: "", address: "", payment: "cod" as "cod" | "upi", distance: "" });
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (it) =>
        (cat === "all" || it.categories?.slug === cat) &&
        (!q || `${it.name} ${it.description}`.toLowerCase().includes(q))
    );
  }, [items, cat, query]);

  const lines = useMemo(
    () =>
      Object.entries(picked)
        .filter(([, q]) => q > 0)
        .map(([id, qty]) => ({ id, qty })),
    [picked]
  );
  const byId = useMemo(() => new Map(items.map((m) => [m.id, m])), [items]);
  const total = lines.reduce((n, l) => n + (byId.get(l.id)?.price_inr ?? 0) * l.qty, 0);

  function setQty(id: string, qty: number) {
    setPicked((p) => ({ ...p, [id]: Math.max(0, Math.min(20, qty)) }));
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const d = form.distance.trim() === "" ? undefined : Number(form.distance);
      const res = await createManualOrder({
        name: form.name,
        phone: form.phone,
        address: form.address,
        payment: form.payment,
        distanceKm: typeof d === "number" && Number.isFinite(d) ? d : undefined,
        lines,
      });
      if (!res.ok || !res.orderId) {
        setError(res.error ?? "Save failed.");
        return;
      }
      // Bill is created automatically â€” land straight on it.
      router.push(`/admin67/orders/${res.orderId}/bill`);
    });
  }

  const inputCls =
    "w-full rounded-xl border border-cream/20 bg-[#faf3e6] px-4 py-2.5 text-sm text-[#2b2118] outline-none transition placeholder:text-sand/60 focus:border-gold/70";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      {/* dish picker */}
      <div className="rounded-2xl border border-cream/10 bg-white p-5">
        <label className="flex items-center gap-2.5 rounded-full border border-cream/20 bg-[#faf3e6] px-5 py-2.5 focus-within:border-gold/60">
          <Search className="h-4 w-4 shrink-0 text-sand/90" />
          <span className="sr-only">Search dishes</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishesâ€¦"
            className="w-full bg-transparent text-sm text-[#2b2118] outline-none placeholder:text-sand/60"
            maxLength={60}
            type="search"
          />
        </label>
        <div className="nice-scroll mt-3 flex gap-2 overflow-x-auto pb-1">
          {[{ slug: "all", name: "All" }, ...cats].map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCat(c.slug)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition ${
                cat === c.slug ? "bg-gold text-[#221809]" : "border border-cream/20 text-sand/90"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <ul className="nice-scroll mt-4 max-h-[420px] space-y-2 overflow-y-auto pr-1">
          {filtered.map((it) => (
            <li
              key={it.id}
              className="flex items-center gap-3 rounded-xl border border-cream/15 p-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#2b2118]">{it.name}</p>
                <p className="text-xs font-bold text-gold">{formatINR(it.price_inr)}</p>
              </div>
              <div className="flex items-center gap-1 rounded-full bg-cream/10 p-1">
                <button
                  type="button"
                  onClick={() => setQty(it.id, (picked[it.id] ?? 0) - 1)}
                  className="grid h-7 w-7 place-items-center rounded-full text-[#2b2118] transition hover:bg-cream/20"
                  aria-label={`One fewer ${it.name}`}
                >
                  <Minus className="h-3.5 w-3.5" strokeWidth={3} />
                </button>
                <span className="min-w-6 text-center text-sm font-black text-[#2b2118]">
                  {picked[it.id] ?? 0}
                </span>
                <button
                  type="button"
                  onClick={() => setQty(it.id, (picked[it.id] ?? 0) + 1)}
                  className="grid h-7 w-7 place-items-center rounded-full text-[#2b2118] transition hover:bg-cream/20"
                  aria-label={`One more ${it.name}`}
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={3} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* customer + submit */}
      <div className="h-fit rounded-2xl border border-cream/10 bg-white p-5">
        <h2 className="font-display text-lg font-bold text-[#2b2118]">Customer</h2>
        <div className="mt-4 space-y-3">
          <input
            className={inputCls}
            value={form.name}
            maxLength={80}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Full name"
            autoComplete="off"
          />
          <input
            className={inputCls}
            value={form.phone}
            maxLength={10}
            inputMode="numeric"
            onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })}
            placeholder="10-digit mobile"
            autoComplete="off"
          />
          <textarea
            className={`${inputCls} min-h-20 resize-y`}
            value={form.address}
            maxLength={500}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Full address"
          />
          <input
            className={inputCls}
            value={form.distance}
            inputMode="decimal"
            maxLength={6}
            onChange={(e) =>
              setForm({ ...form, distance: e.target.value.replace(/[^0-9.]/g, "") })
            }
            placeholder="Distance in km (optional â€” auto fee)"
            autoComplete="off"
          />
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { v: "cod", label: "Cash", icon: Banknote },
                { v: "upi", label: "UPI", icon: Smartphone },
              ] as const
            ).map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => setForm({ ...form, payment: o.v })}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  form.payment === o.v
                    ? "border-gold bg-gold/10 text-gold"
                    : "border-cream/20 text-sand/90"
                }`}
              >
                <o.icon className="h-4 w-4" /> {o.label}
              </button>
            ))}
          </div>
        </div>
        {error && (
          <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
            {error}
          </p>
        )}
        <div className="mt-4 flex items-center justify-between text-sm text-[#2b2118]">
          <span className="text-sand/90">
            {lines.reduce((n, l) => n + l.qty, 0)} items
          </span>
          <span className="font-display text-2xl font-black text-gold">
            {formatINR(total)}
          </span>
        </div>
        <button
          onClick={submit}
          disabled={pending || lines.length === 0}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 disabled:opacity-50"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {pending ? "Savingâ€¦" : "Save + open bill"}
        </button>
      </div>
    </div>
  );
}
