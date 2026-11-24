"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Loader2,
  LogIn,
  MapPin,
  Navigation,
  Smartphone,
  Tag,
  X,
} from "lucide-react";
import { useCart, keyOf } from "@/lib/cart";
import {
  addOnNames,
  formatINR,
  unitPrice,
  validAddOnIds,
  type MenuItem,
} from "@/lib/dishes";
import { createClient } from "@/lib/supabase/client";
import Captcha from "@/components/Captcha";
import { placeOrder, previewCoupon, previewDelivery } from "./actions";
import type { CouponPreview } from "./actions";

type Coords = { lat: number; lng: number; label: string };

export default function CheckoutClient({
  menu,
  deliveryFee,
  freeDeliveryAt,
  acceptingOrders = true,
  closedNote = "",
}: {
  menu: MenuItem[];
  deliveryFee: number;
  freeDeliveryAt: number;
  acceptingOrders?: boolean;
  closedNote?: string;
}) {
  const router = useRouter();
  const { lines, clear } = useCart();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    payment: "cod" as "cod" | "upi",
  });
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<"checking" | "in" | "out">("checking");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<
    Extract<CouponPreview, { ok: true }> | null
  >(null);
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [couponPending, startCouponTransition] = useTransition();

  useEffect(() => {
    let alive = true;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (alive) setSession(data.user ? "in" : "out");
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (alive) setSession(s?.user ? "in" : "out");
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const [coords, setCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [locNote, setLocNote] = useState<string | null>(null);
  const [website, setWebsite] = useState("");
  const [renderedAt, setRenderedAt] = useState(0);
  function stamp() {
    setRenderedAt((t) => (t === 0 ? Date.now() : t));
  }

  const byId = useMemo(() => new Map(menu.map((m) => [m.id, m])), [menu]);
  const detailed = lines
    .map((l) => {
      const item = byId.get(l.id);
      if (!item) return null;
      const addons = validAddOnIds(item, l.addons);
      return { ...l, item, addons, unit: unitPrice(item, addons) };
    })
    .filter((l): l is NonNullable<typeof l> => l !== null);
  const total = detailed.reduce(
    (n, l) => n + (l.item.is_available === false ? 0 : l.unit * l.qty),
    0
  );

  const [quote, setQuote] = useState<{
    addr: string;
    fee: number;
    distanceKm: number | null;
    outsideZone: boolean;
  } | null>(null);

  const trimmedAddress = form.address.trim();
  const quoteFresh = quote !== null && quote.addr === trimmedAddress;
  const quoteLoading = trimmedAddress.length >= 10 && !quoteFresh;
  const delivery = total >= freeDeliveryAt ? 0 : quoteFresh ? quote.fee : deliveryFee;

  useEffect(() => {
    const addr = trimmedAddress;
    if (addr.length < 10) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      previewDelivery(addr, total).then((r) => {
        if (cancelled) return;
        setQuote({
          addr,
          fee: total >= freeDeliveryAt ? 0 : r.fee,
          distanceKm: r.distanceKm,
          outsideZone: r.outsideZone,
        });
      });
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmedAddress, total]);
  const couponDelivery = appliedCoupon ? appliedCoupon.deliveryFee : delivery;
  const couponDiscount = appliedCoupon?.discount ?? 0;
  const payable = total - couponDiscount + couponDelivery;

  // Delivery fee changes as the address resolves, and the cart can change too.
  // Re-check the applied code against the current numbers (server re-checks
  // again when the order is placed).
  useEffect(() => {
    if (!appliedCode) return;
    let alive = true;
    const timer = setTimeout(() => {
      previewCoupon(appliedCode, total, delivery).then((res) => {
        if (!alive) return;
        if (!res.ok) {
          setAppliedCoupon(null);
          setAppliedCode(null);
          setCouponMsg({ ok: false, text: res.error });
          return;
        }
        setAppliedCoupon(res);
      });
    }, 350);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [appliedCode, total, delivery]);

  function detectLocation() {
    setLocNote(null);
    if (!("geolocation" in navigator)) {
      setLocNote("This device has no GPS — type your full address instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: "your GPS pin",
        });
        setLocNote("Location locked — we price delivery from your address.");
      },
      () => {
        setLocating(false);
        setLocNote(
          "Location blocked — type your full address and we will find it."
        );
      },
      { timeout: 10000, maximumAge: 300000 }
    );
  }

  function applyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponMsg({ ok: false, text: "Enter a coupon code." });
      return;
    }
    setCouponMsg(null);
    startCouponTransition(async () => {
      const res = await previewCoupon(code, total, delivery);
      if (!res.ok) {
        setAppliedCoupon(null);
        setAppliedCode(null);
        setCouponMsg({ ok: false, text: res.error });
        return;
      }
      setAppliedCoupon(res);
      setAppliedCode(res.code);
      setCouponInput(res.code);
      setCouponMsg({ ok: true, text: `${res.code} applied.` });
    });
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    setAppliedCode(null);
    setCouponInput("");
    setCouponMsg(null);
  }

  function submit() {
    setError(null);
    if (!agreed) {
      setError("Please accept the Terms to order.");
      return;
    }
    if (!captchaToken) {
      setError("Please tick the captcha box first.");
      return;
    }
    startTransition(async () => {
      const valid = detailed.map((l) => ({
        id: l.id,
        qty: l.qty,
        addons: l.addons,
      }));
      const res = await placeOrder({
        ...form,
        agreed,
        website,
        renderedAt,
        captcha: captchaToken,
        lat: coords?.lat,
        lng: coords?.lng,
        lines: valid,
        coupon: appliedCode,
      });
      if (!res.ok) {
        setError(res.error);
        setCaptchaToken(null);
        setCaptchaKey((k) => k + 1);
        if (/coupon/i.test(res.error)) {
          setAppliedCoupon(null);
          setAppliedCode(null);
          setCouponMsg({ ok: false, text: res.error });
        }
        return;
      }
      clear();
      router.push(
        `/order/success?id=${res.orderId}&total=${res.grandTotal}&subtotal=${res.total}&discount=${res.discount}&delivery=${res.deliveryFee}&dist=${res.distanceKm ?? ""}&coupon=${encodeURIComponent(res.couponCode ?? "")}&phone=${encodeURIComponent(form.phone.replace(/[\s-]/g, ""))}`
      );
    });
  }

  if (detailed.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-cream/15 p-12 text-center">
        <p className="font-display text-2xl">Your cart is empty</p>
        <p className="mt-2 text-sm text-sand/85">
          Add something delicious from the shop first.
        </p>
        <a
          href="/shop"
          className="mt-5 inline-block rounded-full bg-gold px-7 py-3 text-sm font-bold text-[#221809] transition hover:brightness-110"
        >
          Go to shop
        </a>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-xl border border-cream/15 bg-night px-4 py-3 text-sm outline-none transition placeholder:text-sand/65 focus:border-gold/70";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      {/* form */}
      <div
        className="premium-card p-6"
        onFocusCapture={stamp}
        onChangeCapture={stamp}
      >
        <h2 className="font-display text-xl font-semibold">Delivery details</h2>
        {/* Honeypot: invisible to humans, irresistible to bots. */}
        <div aria-hidden="true" hidden className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>
        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/85">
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
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/85">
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
              placeholder="90000 00000"
              autoComplete="tel"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/85">
              Full address (Kolkata)
            </label>
            <textarea
              className={`${inputCls} min-h-24 resize-y`}
              value={form.address}
              maxLength={500}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Flat, street, landmark, area…"
              autoComplete="street-address"
              aria-describedby="address-help"
            />
            <p
              id="address-help"
              className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-sand/90"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {quoteLoading ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin" /> Checking your
                  address…
                </span>
              ) : quoteFresh && quote.distanceKm !== null ? (
                <>
                  ~{quote.distanceKm} km from the kitchen · delivery{" "}
                  {delivery === 0 ? "is free" : formatINR(delivery)}
                </>
              ) : (
                <>
                  Type your full address (house, street, area) so we can work
                  out the delivery distance.
                </>
              )}
            </p>
            {quoteFresh && quote.outsideZone && (
              <p className="mt-1.5 rounded-lg border border-chili/50 bg-chili/10 px-3 py-2 text-xs font-bold text-chili">
                That address looks outside our delivery zone — try a closer
                address or call us.
              </p>
            )}
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/85">
              Delivery location
            </span>
            <button
              type="button"
              onClick={detectLocation}
              disabled={locating}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gold/50 px-4 py-3 text-sm font-bold text-gold transition hover:bg-gold/10 disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Navigation className="h-4 w-4" />
              )}
              {locating
                ? "Locating…"
                : coords
                  ? "Location locked — tap to re-detect"
                  : "Use my location (optional)"}
            </button>
            <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-sand/90">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {coords
                ? `GPS pin captured (${coords.label}). Delivery is priced from your written address.`
                : "Your address is all we need — GPS just helps us double-check the distance."}
            </p>
            {locNote && (
              <p className="mt-1.5 text-xs font-semibold text-gold">{locNote}</p>
            )}
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/85">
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
                  aria-pressed={form.payment === o.v}
                  className={`flex items-center gap-2.5 rounded-xl border px-4 py-3.5 text-sm font-semibold transition ${
                    form.payment === o.v
                      ? "border-gold bg-gold/10 text-gold"
                      : "border-cream/15 text-sand/90 hover:border-cream/30"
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
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-sand/90">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#e9a319]"
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="font-semibold text-gold hover:underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/refunds" className="font-semibold text-gold hover:underline">
              Refund Policy
            </Link>
            .
          </span>
        </label>
        <div className="mt-4">
          <Captcha
            onToken={setCaptchaToken}
            resetKey={captchaKey}
            action="checkout"
          />
        </div>
        {session === "out" && (
          <div className="mt-4 rounded-2xl border border-gold/40 bg-gold/5 p-4 text-center">
            <p className="text-sm font-bold">Log in to place your order</p>
            <p className="mt-1 text-xs text-sand/85">
              Your cart is saved — log in and pick up right where you left off.
            </p>
            <Link
              href="/login?next=/checkout"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-bold text-[#221809] transition hover:brightness-110"
            >
              <LogIn className="h-4 w-4" /> Log in / Sign up
            </Link>
          </div>
        )}
        <button
          onClick={submit}
          disabled={pending || !agreed || session !== "in" || !acceptingOrders}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-4 font-bold text-[#221809] shadow-xl shadow-gold/25 transition hover:brightness-110 disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {pending
            ? "Placing order…"
            : !acceptingOrders
              ? "Kitchen is closed"
              : `Place order · ${formatINR(payable)}`}
        </button>
        {!acceptingOrders ? (
          <p className="mt-3 rounded-xl border border-chili/40 bg-chili/10 px-4 py-3 text-center text-sm font-semibold text-chili">
            We are not taking orders right now
            {closedNote ? ` — ${closedNote}` : "."}
          </p>
        ) : (
          <p className="mt-3 text-center text-[11px] text-sand/90">
            Prices and delivery are verified on our server at checkout — what you
            see is what you pay.
          </p>
        )}
      </div>


      <div className="h-fit premium-card p-6">
        <h2 className="font-display text-xl font-semibold">Order summary</h2>
        <ul className="mt-4 space-y-3">
          {detailed.map((l) => (
            <li key={keyOf(l)} className="flex justify-between gap-3 text-sm">
              <span className="text-sand/90">
                <span className="font-bold text-cream">{l.qty}×</span>{" "}
                {l.item.name}
                {l.addons.length > 0 && (
                  <span className="block text-xs font-semibold text-gold/85">
                    + {addOnNames(l.item, l.addons)}
                  </span>
                )}
              </span>
              <span className="whitespace-nowrap font-semibold">
                {formatINR(l.unit * l.qty)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-cream/10 pt-4">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sand/85">
            Coupon code
          </span>
          {appliedCoupon ? (
            <div className="flex items-center gap-2 rounded-xl border border-leaf/40 bg-leaf/10 px-3 py-2.5">
              <Tag className="h-4 w-4 shrink-0 text-leaf" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-leaf">
                  {appliedCoupon.code}
                </p>
                <p className="truncate text-[11px] text-sand/90">
                  {appliedCoupon.description}
                </p>
              </div>
              <button
                type="button"
                onClick={removeCoupon}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-sand/85 transition hover:bg-cream/10 hover:text-cream"
                aria-label="Remove coupon"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                className={`${inputCls} font-mono uppercase`}
                value={couponInput}
                onChange={(e) =>
                  setCouponInput(
                    e.target.value.toUpperCase().replace(/\s+/g, "")
                  )
                }
                placeholder="BITE10"
                maxLength={24}
                autoComplete="off"
              />
              <button
                type="button"
                onClick={applyCoupon}
                disabled={couponPending}
                className="flex shrink-0 items-center gap-1.5 rounded-xl border border-gold/50 px-4 text-sm font-bold text-gold transition hover:bg-gold/10 disabled:opacity-60"
              >
                {couponPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Tag className="h-4 w-4" />
                )}
                Apply
              </button>
            </div>
          )}
          {couponMsg && !couponMsg.ok && (
            <p className="mt-1.5 text-xs font-semibold text-chili">
              {couponMsg.text}
            </p>
          )}
        </div>
        <div className="mt-4 space-y-1.5 border-t border-cream/10 pt-4 text-sm">
          <div className="flex justify-between text-sand/90">
            <span>Subtotal</span>
            <span>{formatINR(total)}</span>
          </div>
          {couponDiscount > 0 && (
            <div className="flex justify-between text-leaf">
              <span>Coupon {appliedCoupon?.code}</span>
              <span>−{formatINR(couponDiscount)}</span>
            </div>
          )}
          <div className="flex justify-between text-sand/90">
            <span>Delivery</span>
            <span>
              {appliedCoupon && appliedCoupon.deliveryDiscount > 0 && (
                <span className="mr-1.5 text-sand/60 line-through">
                  {formatINR(delivery)}
                </span>
              )}
              {couponDelivery === 0 ? "FREE" : formatINR(couponDelivery)}
            </span>
          </div>
          <div className="flex justify-between pt-1 text-base font-bold">
            <span>Total</span>
            <span className="font-display text-2xl text-gold">
              {formatINR(payable)}
            </span>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-sand/90">
          Free delivery over {formatINR(freeDeliveryAt)}. One coupon per order.
          Coupon and delivery are verified on our server at checkout.
        </p>
      </div>
    </div>
  );
}
