"use client";

import { useMemo, useState, useTransition } from "react";
import {
  BadgeCheck,
  CalendarClock,
  Check,
  Copy,
  Infinity as InfinityIcon,
  Loader2,
  Percent,
  Plus,
  Power,
  TicketPercent,
  Trash2,
  Truck,
  Wand2,
} from "lucide-react";
import {
  createCoupon,
  deleteCoupon,
  listCoupons,
  toggleCoupon,
  type CouponKind,
  type CouponRow,
  type DeliveryMode,
} from "./actions";

const inputCls =
  "w-full rounded-xl border border-cream/15 bg-night px-4 py-2.5 text-sm outline-none transition placeholder:text-sand/65 focus:border-gold/70";
const labelCls =
  "mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/85";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeCode() {
  let out = "BITE";
  for (let i = 0; i < 6; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

function fmtDate(iso: string | null) {
  if (!iso) return "No expiry";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "No expiry";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function kindLabel(c: CouponRow) {
  if (c.kind === "percent") {
    return `${c.percent_off}% off${c.max_discount_inr ? ` · cap ₹${c.max_discount_inr}` : ""}`;
  }
  if (c.kind === "flat") return `₹${c.amount_off} off`;
  if (c.delivery_mode === "cap39") return "Delivery ₹39 cap";
  if (c.delivery_mode === "base_free") return "₹39 off delivery";
  return "Full delivery free";
}

function KindButton({
  active,
  onClick,
  icon: Icon,
  label,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Percent;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-2xl border p-3 text-left transition ${
        active
          ? "border-gold bg-gold/10 text-cream"
          : "border-cream/15 text-sand/90 hover:border-cream/30"
      }`}
    >
      <span className="flex items-center gap-2 text-sm font-bold">
        <Icon className={`h-4 w-4 ${active ? "text-gold" : ""}`} /> {label}
      </span>
      <span className="mt-1 block text-[11px] leading-snug text-sand/85">
        {hint}
      </span>
    </button>
  );
}

export default function CouponsClient({
  initialCoupons,
}: {
  initialCoupons: CouponRow[];
}) {
  const [coupons, setCoupons] = useState<CouponRow[]>(initialCoupons);
  const [code, setCode] = useState("");
  const [kind, setKind] = useState<CouponKind>("percent");
  const [percent, setPercent] = useState("10");
  const [amount, setAmount] = useState("50");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>("cap39");
  const [minOrder, setMinOrder] = useState("0");
  const [maxUses, setMaxUses] = useState("");
  const [perUser, setPerUser] = useState("1");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const active = coupons.filter((c) => c.is_active).length;
    const redemptions = coupons.reduce((n, c) => n + c.used_count, 0);
    return { active, redemptions };
  }, [coupons]);

  function resetForm() {
    setCode("");
    setKind("percent");
    setPercent("10");
    setAmount("50");
    setMaxDiscount("");
    setDeliveryMode("cap39");
    setMinOrder("0");
    setMaxUses("");
    setPerUser("1");
    setExpiresAt("");
    setIsActive(true);
  }

  async function refresh() {
    const res = await listCoupons();
    if (res.coupons.length > 0 || !res.error) setCoupons(res.coupons);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    const fd = new FormData();
    fd.set("code", code);
    fd.set("kind", kind);
    fd.set("percent_off", percent);
    fd.set("amount_off", amount);
    fd.set("max_discount_inr", maxDiscount);
    fd.set("delivery_mode", deliveryMode);
    fd.set("min_order_inr", minOrder);
    fd.set("max_uses", maxUses);
    fd.set("per_user_limit", perUser);
    fd.set("expires_at", expiresAt);
    fd.set("is_active", String(isActive));

    startTransition(async () => {
      const res = await createCoupon(fd);
      if (!res.ok) {
        setMsg({ ok: false, text: res.error ?? "Could not create coupon." });
        return;
      }
      setMsg({
        ok: true,
        text: `Coupon ${res.code} created${isActive ? "" : " (inactive)"}.`,
      });
      resetForm();
      await refresh();
    });
  }

  async function toggle(c: CouponRow) {
    setBusyId(c.id);
    const res = await toggleCoupon(c.id, !c.is_active);
    setBusyId(null);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error ?? "Could not update coupon." });
      return;
    }
    setCoupons((prev) =>
      prev.map((x) => (x.id === c.id ? { ...x, is_active: !x.is_active } : x))
    );
  }

  async function remove(c: CouponRow) {
    setDeletingId(c.id);
    const res = await deleteCoupon(c.id);
    setDeletingId(null);
    setConfirmId(null);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error ?? "Could not delete coupon." });
      return;
    }
    setCoupons((prev) => prev.filter((x) => x.id !== c.id));
    setMsg({ ok: true, text: `Coupon ${c.code} deleted.` });
  }

  async function copy(c: CouponRow) {    try {
      await navigator.clipboard.writeText(c.code);
      setCopiedId(c.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setMsg({ ok: false, text: "Could not copy — select the code manually." });
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-cream/10 bg-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/85">
            Total coupons
          </p>
          <p className="font-display mt-1 text-3xl font-black text-gold">
            {coupons.length}
          </p>
        </div>
        <div className="rounded-2xl border border-cream/10 bg-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/85">
            Active
          </p>
          <p className="font-display mt-1 text-3xl font-black text-leaf">
            {stats.active}
          </p>
        </div>
        <div className="rounded-2xl border border-cream/10 bg-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/85">
            Redemptions
          </p>
          <p className="font-display mt-1 text-3xl font-black text-cream">
            {stats.redemptions}
          </p>
        </div>
      </div>

      <form
        onSubmit={submit}
        className="rounded-3xl border border-gold/25 bg-card p-5 sm:p-6"
      >
        <div className="flex items-center gap-2">
          <TicketPercent className="h-5 w-5 text-gold" />
          <h2 className="font-display text-xl font-bold">Generate a coupon</h2>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelCls}>Coupon code</label>
            <div className="flex gap-2">
              <input
                className={`${inputCls} font-mono uppercase tracking-wider`}
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.toUpperCase().replace(/\s+/g, ""))
                }
                maxLength={24}
                placeholder="Leave blank to auto-generate"
              />
              <button
                type="button"
                onClick={() => setCode(makeCode())}
                className="flex shrink-0 items-center gap-2 rounded-xl border border-gold/50 px-4 text-sm font-bold text-gold transition hover:bg-gold/10"
              >
                <Wand2 className="h-4 w-4" /> Generate
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-sand/85">
              Letters, numbers, dash or underscore. Customers type it at
              checkout.
            </p>
          </div>

          <div className="sm:col-span-2">
            <span className={labelCls}>Discount type</span>
            <div className="grid gap-2 sm:grid-cols-3">
              <KindButton
                active={kind === "percent"}
                onClick={() => setKind("percent")}
                icon={Percent}
                label="Percent off"
                hint="e.g. 10% off, optional ₹ cap"
              />
              <KindButton
                active={kind === "flat"}
                onClick={() => setKind("flat")}
                icon={BadgeCheck}
                label="Flat ₹ off"
                hint="e.g. ₹50 off the food total"
              />
              <KindButton
                active={kind === "delivery"}
                onClick={() => setKind("delivery")}
                icon={Truck}
                label="Delivery"
                hint="₹39 cap, ₹39 off, or full free"
              />
            </div>
          </div>

          {kind === "percent" && (
            <>
              <div>
                <label className={labelCls}>Percent off</label>
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className={inputCls}
                    value={percent}
                    onChange={(e) => setPercent(e.target.value)}
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-sand/85">
                    %
                  </span>
                </div>
              </div>
              <div>
                <label className={labelCls}>Max discount (optional)</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-sand/85">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    className={`${inputCls} pl-8`}
                    value={maxDiscount}
                    onChange={(e) => setMaxDiscount(e.target.value)}
                    placeholder="No cap"
                  />
                </div>
              </div>
            </>
          )}

          {kind === "flat" && (
            <div>
              <label className={labelCls}>Flat discount</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-sand/85">
                  ₹
                </span>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  className={`${inputCls} pl-8`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>
          )}

          {kind === "delivery" && (
            <div className="sm:col-span-2">
              <span className={labelCls}>Delivery coupon type</span>
              <div className="grid gap-2 sm:grid-cols-3">
                <KindButton
                  active={deliveryMode === "cap39"}
                  onClick={() => setDeliveryMode("cap39")}
                  icon={Truck}
                  label="Customer pays ₹39"
                  hint="Per-km free. 4 km → ₹39."
                />
                <KindButton
                  active={deliveryMode === "base_free"}
                  onClick={() => setDeliveryMode("base_free")}
                  icon={Truck}
                  label="₹39 off delivery"
                  hint="Customer pays ₹8/km after 2 km. 4 km → ₹16."
                />
                <KindButton
                  active={deliveryMode === "full"}
                  onClick={() => setDeliveryMode("full")}
                  icon={Truck}
                  label="Full delivery free"
                  hint="Customer pays ₹0 at any distance."
                />
              </div>
            </div>
          )}

          <div>
            <label className={labelCls}>Minimum order (optional)</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-sand/85">
                ₹
              </span>
              <input
                type="number"
                min={0}
                max={20000}
                className={`${inputCls} pl-8`}
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Expiry (optional)</label>
            <input
              type="datetime-local"
              className={inputCls}
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
            <p className="mt-1 text-[11px] text-sand/85">
              Blank = never expires. Times are IST.
            </p>
          </div>

          <div>
            <label className={labelCls}>Total uses (optional)</label>
            <input
              type="number"
              min={1}
              max={100000}
              className={inputCls}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="Unlimited"
            />
          </div>

          <div>
            <label className={labelCls}>Per-user limit (optional)</label>
            <input
              type="number"
              min={1}
              max={1000}
              className={inputCls}
              value={perUser}
              onChange={(e) => setPerUser(e.target.value)}
              placeholder="Unlimited"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-xl border border-cream/15 px-4 py-2.5 text-sm font-semibold text-sand/90">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#e9a319]"
            />
            Active immediately
          </label>
        </div>

        {msg && (
          <p
            role="status"
            className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
              msg.ok
                ? "border-leaf/40 bg-leaf/10 text-leaf"
                : "border-chili/50 bg-chili/10 text-chili"
            }`}
          >
            {msg.text}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-5 flex items-center justify-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-black text-[#221809] transition hover:brightness-110 disabled:opacity-60"
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" strokeWidth={3} />
          )}
          {pending ? "Creating…" : "Create coupon"}
        </button>
      </form>

      <div>
        <h2 className="font-display text-xl font-bold">Your coupons</h2>
        <p className="mt-1 text-sm text-sand/85">
          Codes can be paused any time. Unused codes can be deleted; codes with
          redemptions must be paused instead. Usage counts exclude cancelled
          orders.
        </p>

        <ul className="mt-4 space-y-2.5">
          {coupons.length === 0 ? (
            <li className="rounded-2xl border border-dashed border-cream/15 p-10 text-center text-sm text-sand/85">
              No coupons yet. Generate your first code above.
            </li>
          ) : (
            coupons.map((c) => (
              <li
                key={c.id}
                className={`rounded-2xl border p-4 transition ${
                  c.is_active
                    ? "border-cream/10 bg-card"
                    : "border-cream/10 bg-card/50 opacity-70"
                }`}
              >
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-black tracking-wider text-gold">
                        {c.code}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                          c.is_active
                            ? "bg-leaf/15 text-leaf"
                            : "bg-cream/10 text-sand/85"
                        }`}
                      >
                        {c.is_active ? "Active" : "Paused"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-cream">
                      {kindLabel(c)}
                    </p>
                    <p className="mt-1 text-xs text-sand/90">
                      {c.used_count}
                      {c.max_uses !== null ? ` / ${c.max_uses}` : " / ∞"} used
                      {" · "}
                      {c.per_user_limit !== null
                        ? `${c.per_user_limit} per customer`
                        : "unlimited per customer"}
                      {c.min_order_inr > 0
                        ? ` · min order ₹${c.min_order_inr}`
                        : ""}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-sand/85">
                      <CalendarClock className="h-3.5 w-3.5" />
                      {fmtDate(c.expires_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copy(c)}
                      className="grid h-9 w-9 place-items-center rounded-full bg-cream/5 transition hover:bg-cream/10"
                      aria-label={`Copy ${c.code}`}
                      title="Copy code"
                    >
                      {copiedId === c.id ? (
                        <Check className="h-4 w-4 text-leaf" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggle(c)}
                      disabled={busyId === c.id}
                      className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition disabled:opacity-60 ${
                        c.is_active
                          ? "bg-cream/5 text-sand/90 hover:bg-chili/15 hover:text-chili"
                          : "bg-leaf/15 text-leaf hover:bg-leaf/25"
                      }`}
                    >
                      {busyId === c.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Power className="h-3.5 w-3.5" />
                      )}
                      {c.is_active ? "Pause" : "Activate"}
                    </button>
                    {confirmId === c.id ? (
                      <span className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => remove(c)}
                          disabled={deletingId === c.id}
                          className="flex items-center gap-1.5 rounded-full bg-chili px-3.5 py-2 text-xs font-black text-white transition hover:brightness-110 disabled:opacity-60"
                        >
                          {deletingId === c.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="rounded-full bg-cream/5 px-3 py-2 text-xs font-bold text-sand/90 transition hover:bg-cream/10"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmId(c.id);
                          setMsg(null);
                        }}
                        className="grid h-9 w-9 place-items-center rounded-full bg-cream/5 text-sand/90 transition hover:bg-chili/15 hover:text-chili"
                        aria-label={`Delete ${c.code}`}
                        title="Delete coupon"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))
          )}
        </ul>

        <p className="mt-4 flex items-center gap-1.5 text-xs text-sand/85">
          <InfinityIcon className="h-3.5 w-3.5" /> Blank limits mean unlimited.
          Coupons never stack — one code per order.
        </p>
      </div>
    </div>
  );
}
