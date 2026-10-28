"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Bike,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  ShoppingBag,
  StickyNote,
  Trash2,
  Utensils,
  Wallet,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/dishes";
import { quoteDelivery, type ZoneConfig } from "@/lib/distance";
import {
  deleteHeld,
  getWalletPoints,
  parkBill,
  posSaveBill,
  setItemAvailability,
  type PosLine,
} from "./actions";

export type AddOn = { id: string; name: string; price: number };

type PosItem = {
  id: string;
  name: string;
  price_inr: number;
  is_veg: boolean;
  is_available: boolean;
  category_id: string | null;
  add_ons: AddOn[] | null;
};

type PosCat = { id: string; name: string };
type PosTable = { id: string; label: string; seats: number };

export type OrderType = "dine_in" | "delivery" | "pickup";

export type HeldLine = {
  id: string;
  name: string;
  unit: number;
  qty: number;
  addons: AddOn[];
  note: string;
};

export type HeldBill = {
  id: string;
  orderType: OrderType;
  tableLabel: string;
  name: string;
  phone: string;
  address: string;
  lines: HeldLine[];
  createdAt: string;
};

type Line = {
  key: string;
  id: string;
  name: string;
  unit: number; // base + add-ons
  addons: AddOn[];
  qty: number;
  note: string;
};

const TYPES: { id: OrderType; label: string; icon: typeof Utensils }[] = [
  { id: "dine_in", label: "Dine-in", icon: Utensils },
  { id: "delivery", label: "Delivery", icon: Bike },
  { id: "pickup", label: "Pickup", icon: ShoppingBag },
];

export default function PosClient({
  items,
  cats,
  tables,
  tablesReady,
  occupiedLabels,
  held,
  zone,
  prefill,
}: {
  items: PosItem[];
  cats: PosCat[];
  tables: PosTable[];
  tablesReady: boolean;
  occupiedLabels: string[];
  held: HeldBill[];
  zone: ZoneConfig;
  prefill: { name: string; phone: string };
}) {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [lines, setLines] = useState<Line[]>([]);
  const [pickItem, setPickItem] = useState<PosItem | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("dine_in");
  const [table, setTable] = useState("");
  const [name, setName] = useState(prefill.name);
  const [phone, setPhone] = useState(prefill.phone);
  const [address, setAddress] = useState("");
  const [distance, setDistance] = useState("");
  const [feeOverride, setFeeOverride] = useState("");
  const [discountMode, setDiscountMode] = useState<"flat" | "pct">("flat");
  const [discountValue, setDiscountValue] = useState("");
  const [charges, setCharges] = useState("");
  const [points, setPoints] = useState<number | null>(null);
  const [redeem, setRedeem] = useState("");
  const [heldOpen, setHeldOpen] = useState(held.length > 0);
  const [payment, setPayment] = useState<"cod" | "upi">("cod");
  const [isPaid, setIsPaid] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [transBusy, startTrans] = useTransition();

  const catName = useMemo(
    () => new Map(cats.map((c) => [c.id, c.name])),
    [cats]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (it) =>
        (cat === "all" || it.category_id === cat) &&
        (q === "" || it.name.toLowerCase().includes(q))
    );
  }, [items, cat, query]);

  const occupied = useMemo(() => new Set(occupiedLabels), [occupiedLabels]);

  const addToCart = (it: PosItem, addons: AddOn[], note = "") => {
    setLines((cur) => {
      const key = it.id + "|" + addons.map((a) => a.id).sort().join(",");
      const idx = cur.findIndex((l) => l.key === key);
      if (idx >= 0) {
        const next = [...cur];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...cur,
        {
          key,
          id: it.id,
          name: it.name,
          unit: it.price_inr + addons.reduce((n, a) => n + a.price, 0),
          addons,
          qty: 1,
          note,
        },
      ];
    });
    setError(null);
  };

  const tapItem = (it: PosItem) => {
    if (!it.is_available) return;
    const addons = it.add_ons ?? [];
    if (addons.length === 0) {
      addToCart(it, []);
      return;
    }
    setPickItem(it);
    setPicked([]);
  };

  const setQty = (key: string, qty: number) => {
    setLines((cur) =>
      qty <= 0
        ? cur.filter((l) => l.key !== key)
        : cur.map((l) => (l.key === key ? { ...l, qty } : l))
    );
  };

  const editNote = (key: string) => {
    const cur = lines.find((l) => l.key === key);
    if (!cur) return;
    const note = window.prompt(
      "Note for the kitchen (e.g. less spicy, no onion). Leave empty to clear:",
      cur.note
    );
    if (note === null) return;
    const clean = note.trim().replace(/\s+/g, " ").slice(0, 120);
    setLines((all) =>
      all.map((l) => (l.key === key ? { ...l, note: clean } : l))
    );
  };

  const toggleAvail = (it: PosItem) => {
    startTrans(async () => {
      const res = await setItemAvailability(it.id, !it.is_available);
      if (!res.ok) setError(res.error ?? "Could not update the dish.");
      router.refresh();
    });
  };

  // ── loyalty ──
  async function lookupPoints() {
    const p = phone.replace(/[\s-]/g, "");
    if (!/^[6-9][0-9]{9}$/.test(p)) {
      setPoints(null);
      return;
    }
    const res = await getWalletPoints(p);
    setPoints(res.ok ? res.points ?? 0 : null);
  }

  // ── hold / resume ──
  async function hold() {
    if (lines.length === 0) return setError("Add at least one dish to hold.");
    if (orderType === "dine_in" && !table)
      return setError("Pick a table before holding a dine-in bill.");
    const res = await parkBill({
      orderType,
      tableLabel: table,
      name,
      phone: phone.replace(/[\s-]/g, ""),
      address,
      lines: lines.map((l) => ({
        id: l.id,
        name: l.name,
        unit: l.unit,
        qty: l.qty,
        addons: l.addons,
        note: l.note,
      })),
    });
    if (!res.ok) return setError(res.error ?? "Could not hold the bill.");
    clearAll();
    router.refresh();
    setHeldOpen(true);
  }

  function resume(h: HeldBill) {
    setOrderType(h.orderType);
    setTable(h.tableLabel);
    setName(h.name);
    setPhone(h.phone);
    setAddress(h.address);
    setLines(
      h.lines.map((l) => ({
        key: l.id + "|" + l.addons.map((a) => a.id).sort().join(","),
        id: l.id,
        name: l.name,
        unit: l.unit,
        addons: l.addons,
        qty: l.qty,
        note: l.note,
      }))
    );
    setError(null);
    startTrans(async () => {
      await deleteHeld(h.id);
      router.refresh();
    });
    setHeldOpen(false);
  }

  function discardHeld(id: string) {
    if (!window.confirm("Discard this held bill?")) return;
    startTrans(async () => {
      await deleteHeld(id);
      router.refresh();
    });
  }

  // ── totals ──
  const subtotal = lines.reduce((n, l) => n + l.unit * l.qty, 0);
  const dv = discountValue.trim() === "" ? 0 : Number(discountValue);
  let discount = 0;
  if (Number.isFinite(dv) && dv > 0) {
    discount =
      discountMode === "pct"
        ? Math.round((subtotal * Math.min(dv, 100)) / 100)
        : dv;
  }
  discount = Math.min(discount, Math.max(0, subtotal - 1));

  // Loyalty redemption — 1 pt = ₹1, never below a ₹1 bill.
  const rawRedeem = Math.round(Number(redeem) || 0);
  const redeemNum = Math.min(
    Math.max(0, rawRedeem),
    Math.max(0, points ?? 0),
    Math.max(0, subtotal - discount - 1)
  );

  const chargesNum =
    charges.trim() === "" || !Number.isFinite(Number(charges))
      ? 0
      : Math.min(500, Math.max(0, Math.round(Number(charges))));

  const distNum =
    distance.trim() === "" || !Number.isFinite(Number(distance))
      ? null
      : Number(distance);
  const overrideNum =
    feeOverride.trim() === "" || !Number.isFinite(Number(feeOverride))
      ? null
      : Math.round(Number(feeOverride));
  const qResult = orderType === "delivery" ? quoteDelivery(distNum, zone) : null;
  const autoFee = qResult && qResult.ok ? qResult.fee : null;
  const outsideZone =
    orderType === "delivery" && overrideNum === null && qResult !== null && !qResult.ok;
  const fee =
    overrideNum !== null
      ? Math.min(500, Math.max(0, overrideNum))
      : autoFee !== null
        ? Math.min(500, Math.max(0, autoFee))
        : 0;

  const grand = subtotal - discount - redeemNum + chargesNum + fee;

  // ── save ──
  async function save() {
    if (submitting) return;
    setError(null);
    if (lines.length === 0) return setError("Add at least one dish.");
    if (name.trim().length < 2) return setError("Customer name too short.");
    if (!/^[6-9][0-9]{9}$/.test(phone.replace(/[\s-]/g, "")))
      return setError("Enter a valid 10-digit mobile number.");
    if (orderType === "delivery" && address.trim().length < 10)
      return setError("Enter the full delivery address (min 10 characters).");
    if (orderType === "dine_in" && !table)
      return setError("Pick a table for this dine-in bill.");

    const payload: PosLine[] = lines.map((l) => ({
      id: l.id,
      qty: l.qty,
      addons: l.addons.map((a) => a.id),
      note: l.note,
    }));

    setSubmitting(true);
    const res = await posSaveBill({
      name,
      phone: phone.replace(/[\s-]/g, ""),
      address,
      payment,
      orderType,
      tableLabel: table,
      distanceKm: distance,
      feeOverride: feeOverride,
      discountMode,
      discountValue,
      charges,
      redeemPoints: String(redeemNum),
      isPaid,
      lines: payload,
    });
    setSubmitting(false);
    if (!res.ok) return setError(res.error ?? "Could not save the bill.");
    router.push(`/bills67/bills/${res.orderId}?print=1`);
  }

  function clearAll() {
    setLines([]);
    setTable("");
    setDiscountValue("");
    setCharges("");
    setFeeOverride("");
    setDistance("");
    setRedeem("");
    setError(null);
    if (!prefill.name) setName("");
    if (!prefill.phone) setPhone("");
    setAddress("");
    setPoints(null);
    setIsPaid(false);
  }

  const typeMeta = TYPES.find((t) => t.id === orderType)!;

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr,400px]">
      {/* ═══ LEFT — menu ═══ */}
      <div className="min-w-0">
        {!tablesReady && (
          <div className="mb-4 rounded-2xl border border-chili/40 bg-chili/10 px-4 py-3 text-sm font-semibold text-chili">
            Dine-in tables, discounts and day-close need the DB update — run
            supabase/bills67.sql in Supabase → SQL Editor first.
          </div>
        )}

        {/* order type */}
        <div className="flex flex-wrap items-center gap-2">
          {TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setOrderType(t.id);
                setError(null);
              }}
              aria-pressed={orderType === t.id}
              className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${
                orderType === t.id
                  ? "bg-gold text-[#221809] shadow-lg shadow-gold/20"
                  : "border border-cream/15 text-sand/70 hover:text-cream"
              }`}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>

        {/* search */}
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-sand/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes…"
            className="w-full rounded-2xl border border-cream/15 bg-white/5 py-3 pl-11 pr-4 text-sm font-semibold text-cream placeholder:text-sand/40 outline-none focus:border-gold/60"
          />
        </div>

        {/* categories */}
        <div className="nice-scroll mt-3 flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setCat("all")}
            aria-pressed={cat === "all"}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition ${
              cat === "all"
                ? "bg-gold text-[#221809]"
                : "border border-cream/15 text-sand/70 hover:text-cream"
            }`}
          >
            All
          </button>
          {cats.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              aria-pressed={cat === c.id}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition ${
                cat === c.id
                  ? "bg-gold text-[#221809]"
                  : "border border-cream/15 text-sand/70 hover:text-cream"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* item grid */}
        {filtered.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-dashed border-cream/15 p-10 text-center text-sm text-sand/60">
            No dishes match.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 2xl:grid-cols-4">
            {filtered.map((it) => (
              <div
                key={it.id}
                role="button"
                tabIndex={it.is_available ? 0 : -1}
                onClick={() => tapItem(it)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    tapItem(it);
                  }
                }}
                className={`group relative cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                  it.is_available
                    ? "border-cream/15 bg-white/5 hover:border-gold/60 hover:bg-gold/5 active:scale-[0.98]"
                    : "border-cream/10 bg-white/[0.03] opacity-50"
                }`}
              >
                <span
                  className={`absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full border-2 ${
                    it.is_veg
                      ? "border-lime-600 bg-lime-500"
                      : "border-chili bg-chili"
                  }`}
                  title={it.is_veg ? "Veg" : "Non-veg"}
                />
                <p className="pr-5 text-sm font-bold leading-snug text-cream">
                  {it.name}
                </p>
                <p className="mt-1.5 text-xs font-semibold text-sand/50">
                  {catName.get(it.category_id ?? "") ?? "—"}
                </p>
                <p className="mt-2 flex items-center justify-between">
                  <span className="font-display text-base font-black text-gold">
                    {formatINR(it.price_inr)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {/* quick availability toggle (86 the dish) */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleAvail(it);
                      }}
                      disabled={transBusy}
                      title={
                        it.is_available
                          ? "Mark not available"
                          : "Mark available"
                      }
                      aria-label={
                        it.is_available
                          ? `Mark ${it.name} not available`
                          : `Mark ${it.name} available`
                      }
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-cream/15 text-sand/45 transition hover:border-gold/60 hover:text-gold disabled:opacity-50"
                    >
                      {transBusy ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : it.is_available ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {it.is_available ? (
                      <>
                        {(it.add_ons?.length ?? 0) > 0 ? (
                          <span className="rounded-full bg-cream/10 px-2 py-0.5 text-[10px] font-bold text-sand/70">
                            +{(it.add_ons ?? []).length} extras
                          </span>
                        ) : (
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/15 text-gold transition group-hover:bg-gold group-hover:text-[#221809]">
                            <Plus className="h-4 w-4" />
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-[10px] font-bold uppercase tracking-wide text-sand/40">
                        Not available
                      </span>
                    )}
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ═══ RIGHT — cart ═══ */}
      <div className="min-w-0">
        {/* held bills */}
        {held.length > 0 && (
          <div className="premium-card mb-3 p-3">
            <button
              onClick={() => setHeldOpen((v) => !v)}
              aria-expanded={heldOpen}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="flex items-center gap-2 text-sm font-bold text-gold">
                <Layers className="h-4 w-4" /> Held bills
                <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-black">
                  {held.length}
                </span>
              </span>
              <span className="text-[11px] font-bold text-sand/50">
                {heldOpen ? "Hide" : "Show"}
              </span>
            </button>
            {heldOpen && (
              <ul className="mt-2 space-y-1.5">
                {held.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-center gap-2 rounded-xl border border-cream/10 bg-white/5 px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-cream">
                        {h.orderType === "dine_in" && h.tableLabel
                          ? `${h.tableLabel} · `
                          : ""}
                        {h.name || "Walk-in"}{" "}
                        <span className="font-normal text-sand/50">
                          · {h.lines.reduce((n, l) => n + l.qty, 0)} items ·{" "}
                          {formatINR(h.lines.reduce((n, l) => n + l.unit * l.qty, 0))}
                        </span>
                      </p>
                      <p className="text-[10px] text-sand/40">
                        held{" "}
                        {new Date(h.createdAt).toLocaleTimeString("en-IN", {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <button
                      onClick={() => resume(h)}
                      className="flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[10px] font-black text-[#221809] transition hover:brightness-110"
                    >
                      <Play className="h-3 w-3" /> Resume
                    </button>
                    <button
                      onClick={() => discardHeld(h.id)}
                      className="rounded-full border border-cream/15 p-1 text-sand/50 transition hover:border-chili/50 hover:text-chili"
                      aria-label="Discard held bill"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="premium-card sticky top-20 p-4">
          <div className="flex items-center justify-between">
            <p className="font-display text-lg font-black">
              <typeMeta.icon className="mr-2 inline h-4 w-4 text-gold" />
              {typeMeta.label} bill
            </p>
            {lines.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={hold}
                  title="Hold this bill (park it, settle later)"
                  className="flex items-center gap-1 rounded-full border border-gold/40 px-3 py-1 text-xs font-bold text-gold transition hover:bg-gold/10"
                >
                  <Pause className="h-3 w-3" /> Hold
                </button>
                <button
                  onClick={clearAll}
                  className="flex items-center gap-1 rounded-full border border-cream/15 px-3 py-1 text-xs font-bold text-sand/60 transition hover:border-chili/50 hover:text-chili"
                >
                  <Trash2 className="h-3 w-3" /> Clear
                </button>
              </div>
            )}
          </div>

          {/* dine-in tables */}
          {orderType === "dine_in" && (
            <div className="mt-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-sand/50">
                Table
              </p>
              {tables.length === 0 ? (
                <p className="mt-1.5 text-xs text-sand/50">
                  No tables yet — add them under “Dine-in tables”.
                </p>
              ) : (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {tables.map((t) => {
                    const busy = occupied.has(t.label);
                    return (
                      <button
                        key={t.id}
                        onClick={() => !busy && setTable(table === t.label ? "" : t.label)}
                        disabled={busy}
                        aria-pressed={table === t.label}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          busy
                            ? "cursor-not-allowed border-chili/40 bg-chili/10 text-chili"
                            : table === t.label
                              ? "border-gold bg-gold text-[#221809]"
                              : "border-cream/20 text-sand/70 hover:border-gold/60 hover:text-cream"
                        }`}
                      >
                        {t.label}
                        <span className="ml-1 text-[10px] font-semibold opacity-70">
                          {t.seats}s
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* lines */}
          <div className="nice-scroll mt-3 max-h-64 space-y-2 overflow-y-auto">
            {lines.length === 0 ? (
              <p className="rounded-xl border border-dashed border-cream/15 p-6 text-center text-xs text-sand/50">
                Tap dishes to add them.
              </p>
            ) : (
              lines.map((l) => (
                <div
                  key={l.key}
                  className="rounded-xl border border-cream/10 bg-white/5 px-3 py-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-cream">
                        {l.name}
                      </p>
                      {l.addons.length > 0 && (
                        <p className="truncate text-[11px] font-semibold text-sand/50">
                          + {l.addons.map((a) => a.name).join(", ")}
                        </p>
                      )}
                      {l.note && (
                        <p className="truncate text-[11px] font-bold text-gold">
                          ✎ {l.note}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        onClick={() => editNote(l.key)}
                        title={l.note ? "Edit note" : "Add kitchen note"}
                        className={`rounded-full p-1 transition ${
                          l.note
                            ? "text-gold hover:bg-gold/10"
                            : "text-sand/35 hover:bg-gold/10 hover:text-gold"
                        }`}
                        aria-label={`Note for ${l.name}`}
                      >
                        <StickyNote className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setQty(l.key, 0)}
                        className="text-sand/40 transition hover:text-chili"
                        aria-label={`Remove ${l.name}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setQty(l.key, l.qty - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-cream/20 text-sand/80 transition hover:border-gold/60 hover:text-gold"
                        aria-label={`Less ${l.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center font-black text-cream">
                        {l.qty}
                      </span>
                      <button
                        onClick={() => setQty(l.key, l.qty + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-cream/20 text-sand/80 transition hover:border-gold/60 hover:text-gold"
                        aria-label={`More ${l.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-black text-gold">
                      {formatINR(l.unit * l.qty)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* customer */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Customer name"
              className="rounded-xl border border-cream/15 bg-white/5 px-3 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/40 outline-none focus:border-gold/60"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={lookupPoints}
              inputMode="numeric"
              placeholder="Mobile number"
              className="rounded-xl border border-cream/15 bg-white/5 px-3 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/40 outline-none focus:border-gold/60"
            />
          </div>

          {/* loyalty */}
          {points !== null && (
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-gold/25 bg-gold/5 px-3 py-2">
              <Wallet className="h-4 w-4 shrink-0 text-gold" />
              {points > 0 ? (
                <>
                  <p className="min-w-0 flex-1 truncate text-[11px] font-bold text-sand/80">
                    {points} pts <span className="text-sand/45">(₹{points} · 1 pt = ₹1)</span>
                  </p>
                  <input
                    value={redeem}
                    onChange={(e) => setRedeem(e.target.value)}
                    inputMode="numeric"
                    placeholder="Use pts"
                    className="w-20 rounded-lg border border-cream/15 bg-white/5 px-2 py-1.5 text-xs font-bold text-cream placeholder:text-sand/40 outline-none focus:border-gold/60"
                  />
                </>
              ) : (
                <p className="text-[11px] font-semibold text-sand/60">
                  No points yet — every ₹100 paid earns 1 pt (₹1 off later).
                </p>
              )}
            </div>
          )}

          {orderType === "delivery" && (
            <>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={2}
                placeholder="Delivery address"
                className="mt-2 w-full rounded-xl border border-cream/15 bg-white/5 px-3 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/40 outline-none focus:border-gold/60"
              />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="relative">
                  <input
                    value={distance}
                    onChange={(e) => setDistance(e.target.value)}
                    inputMode="decimal"
                    placeholder="Distance km"
                    className="w-full rounded-xl border border-cream/15 bg-white/5 px-3 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/40 outline-none focus:border-gold/60"
                  />
                </div>
                <input
                  value={feeOverride}
                  onChange={(e) => setFeeOverride(e.target.value)}
                  inputMode="numeric"
                  placeholder={`Fee ₹ (blank = auto${fee > 0 ? ` ${fee}` : ""})`}
                  className="rounded-xl border border-cream/15 bg-white/5 px-3 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/40 outline-none focus:border-gold/60"
                />
              </div>
              <p className="mt-1.5 text-[11px] font-semibold text-sand/50">
                {outsideZone
                  ? "Outside the delivery zone — enter a fee manually to override."
                  : fee === 0
                    ? `Free delivery within ${zone.baseKm} km.`
                    : `Auto fee ${formatINR(autoFee ?? zone.baseFee)} — override above if needed.`}
              </p>
            </>
          )}

          {/* discount + charges */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="flex overflow-hidden rounded-xl border border-cream/15">
              <button
                onClick={() => setDiscountMode("flat")}
                aria-pressed={discountMode === "flat"}
                className={`px-3 text-xs font-black transition ${
                  discountMode === "flat"
                    ? "bg-gold text-[#221809]"
                    : "bg-white/5 text-sand/60"
                }`}
              >
                ₹
              </button>
              <button
                onClick={() => setDiscountMode("pct")}
                aria-pressed={discountMode === "pct"}
                className={`px-3 text-xs font-black transition ${
                  discountMode === "pct"
                    ? "bg-gold text-[#221809]"
                    : "bg-white/5 text-sand/60"
                }`}
              >
                %
              </button>
              <input
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                inputMode="numeric"
                placeholder="Discount"
                className="w-full bg-white/5 px-3 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/40 outline-none"
              />
            </div>
            <input
              value={charges}
              onChange={(e) => setCharges(e.target.value)}
              inputMode="numeric"
              placeholder="Packing / service ₹"
              className="rounded-xl border border-cream/15 bg-white/5 px-3 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/40 outline-none focus:border-gold/60"
            />
          </div>

          {/* payment */}
          <div className="mt-3 flex items-center gap-2">
            <div className="flex flex-1 overflow-hidden rounded-xl border border-cream/15">
              {(["cod", "upi"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPayment(p)}
                  aria-pressed={payment === p}
                  className={`flex-1 px-3 py-2.5 text-xs font-black uppercase transition ${
                    payment === p
                      ? "bg-gold text-[#221809]"
                      : "bg-white/5 text-sand/60 hover:text-cream"
                  }`}
                >
                  {p === "cod" ? "Cash" : "UPI"}
                </button>
              ))}
            </div>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-cream/15 bg-white/5 px-3 py-2.5">
              <input
                type="checkbox"
                checked={isPaid}
                onChange={(e) => setIsPaid(e.target.checked)}
                className="h-4 w-4 accent-[#e8a33d]"
              />
              <span className="text-xs font-bold text-sand/70">Received</span>
            </label>
          </div>

          {/* totals */}
          <div className="mt-3 space-y-1 border-t border-cream/10 pt-3 text-sm">
            <div className="flex justify-between text-sand/60">
              <span>Subtotal</span>
              <span className="font-bold">{formatINR(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-lime-400">
                <span>Discount</span>
                <span className="font-bold">−{formatINR(discount)}</span>
              </div>
            )}
            {redeemNum > 0 && (
              <div className="flex justify-between text-lime-400">
                <span>Loyalty points</span>
                <span className="font-bold">−{formatINR(redeemNum)}</span>
              </div>
            )}
            {chargesNum > 0 && (
              <div className="flex justify-between text-sand/60">
                <span>Packing / service</span>
                <span className="font-bold">+{formatINR(chargesNum)}</span>
              </div>
            )}
            {orderType === "delivery" && (
              <div className="flex justify-between text-sand/60">
                <span>Delivery</span>
                <span className="font-bold">
                  {fee === 0 ? "FREE" : `+${formatINR(fee)}`}
                </span>
              </div>
            )}
            <div className="flex items-baseline justify-between pt-1">
              <span className="font-display text-base font-black">Total</span>
              <span className="font-display text-2xl font-black text-gold">
                {formatINR(grand)}
              </span>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-chili/50 bg-chili/10 px-3 py-2.5 text-xs font-bold text-chili"
            >
              {error}
            </p>
          )}

          <button
            onClick={save}
            disabled={submitting}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gold py-3.5 text-sm font-black text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShoppingBag className="h-4 w-4" />
            )}
            Save &amp; print bill · {formatINR(grand)}
          </button>
        </div>
      </div>

      {/* ═══ add-on picker ═══ */}
      {pickItem && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center"
          onClick={() => setPickItem(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-cream/15 bg-[#2a1e12] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-lg font-black text-cream">
                  {pickItem.name}
                </p>
                <p className="text-xs font-semibold text-sand/50">
                  {formatINR(pickItem.price_inr)} · add extras (max 4)
                </p>
              </div>
              <button
                onClick={() => setPickItem(null)}
                className="rounded-full border border-cream/15 p-1.5 text-sand/60 transition hover:text-cream"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {(pickItem.add_ons ?? []).map((a) => {
                const on = picked.includes(a.id);
                return (
                  <button
                    key={a.id}
                    onClick={() =>
                      setPicked((cur) =>
                        on ? cur.filter((x) => x !== a.id) : [...cur, a.id]
                      )
                    }
                    disabled={!on && picked.length >= 4}
                    aria-pressed={on}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-sm font-bold transition ${
                      on
                        ? "border-gold bg-gold/10 text-gold"
                        : "border-cream/15 text-sand/80 hover:border-gold/50"
                    } ${!on && picked.length >= 4 ? "cursor-not-allowed opacity-40" : ""}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                          on ? "border-gold bg-gold text-[#221809]" : "border-cream/30"
                        }`}
                      >
                        {on ? "✓" : ""}
                      </span>
                      {a.name}
                    </span>
                    <span>+{formatINR(a.price)}</span>
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => {
                if (!pickItem) return;
                addToCart(
                  pickItem,
                  (pickItem.add_ons ?? []).filter((a) => picked.includes(a.id))
                );
                setPickItem(null);
                setPicked([]);
              }}
              className="mt-4 w-full rounded-2xl bg-gold py-3 text-sm font-black text-[#221809] transition hover:brightness-110 active:scale-[0.99]"
            >
              Add to bill ·{" "}
              {formatINR(
                pickItem.price_inr +
                  (pickItem.add_ons ?? [])
                    .filter((a) => picked.includes(a.id))
                    .reduce((n, a) => n + a.price, 0)
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
