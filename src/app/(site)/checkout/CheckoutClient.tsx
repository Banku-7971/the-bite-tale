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
import { placeOrder, previewDelivery } from "./actions";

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
  // Bot traps: honeypot (humans never see/fill it) + timestamp of the
  // visitor's first interaction with the form (event handler, not render).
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

  // Delivery quote comes from the SERVER (it prices from the address, not
  // from anything the browser can lie about) â€” so the number shown here is
  // exactly the number charged at submit time. The quote is tagged with the
  // address it was computed for, so a stale quote can never be shown.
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
  const grand = total + delivery;

  function detectLocation() {
    setLocNote(null);
    if (!("geolocation" in navigator)) {
      setLocNote("This device has no GPS â€” type your full address instead.");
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
        setLocNote("Location locked â€” we price delivery from your address.");
      },
      () => {
        setLocating(false);
        setLocNote(
          "Location blocked â€” type your full address and we will find it."
        );
      },
      { timeout: 10000, maximumAge: 300000 }
    );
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
      // Only dishes that still exist (ignores stale saved IDs); add-ons go as
      // IDs and get re-priced server-side.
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
      });
      if (!res.ok) {
        setError(res.error);
        setCaptchaToken(null);
        setCaptchaKey((k) => k + 1);
        return;
      }
      clear();
      router.push(
        `/order/success?id=${res.orderId}&total=${res.grandTotal}&subtotal=${res.total}&delivery=${res.deliveryFee}&dist=${res.distanceKm ?? ""}&phone=${encodeURIComponent(form.phone.replace(/[\s-]/g, ""))}`
      );
    });
  }

  if (detailed.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-cream/15 p-12 text-center">
        <p className="font-display text-2xl">Your thali is empty</p>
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
    "w-full rounded-xl border border-cream/15 bg-night px-4 py-3 text-sm outline-none transition placeholder:text-sand/60 focus:border-gold/70";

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
              placeholder="Flat, street, landmark, areaâ€¦"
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
                  addressâ€¦
                </span>
              ) : quoteFresh && quote.distanceKm !== null ? (
                <>
                  ~{quote.distanceKm} km from the kitchen Â· delivery{" "}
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
                That address looks outside our delivery zone â€” try a closer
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
                ? "Locatingâ€¦"
                : coords
                  ? "Location locked â€” tap to re-detect"
                  : "Use my location (optional)"}
            </button>
            <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-sand/90">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {coords
                ? `GPS pin captured (${coords.label}). Delivery is priced from your written address.`
                : "Your address is all we need â€” GPS just helps us double-check the distance."}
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
              One account per thali â€” keeps spam and fake orders out. Your cart
              is saved.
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
            ? "Placing orderâ€¦"
            : !acceptingOrders
              ? "Kitchen is closed"
              : `Place order Â· ${formatINR(grand)}`}
        </button>
        {!acceptingOrders ? (
          <p className="mt-3 rounded-xl border border-chili/40 bg-chili/10 px-4 py-3 text-center text-sm font-semibold text-chili">
            We are not taking orders right now
            {closedNote ? ` â€” ${closedNote}` : "."}
          </p>
        ) : (
          <p className="mt-3 text-center text-[11px] text-sand/90">
            Prices and delivery are verified on our server at checkout â€” what you
            see is what you pay.
          </p>
        )}
      </div>

      {/* summary */}
      <div className="h-fit premium-card p-6">
        <h2 className="font-display text-xl font-semibold">Order summary</h2>
        <ul className="mt-4 space-y-3">
          {detailed.map((l) => (
            <li key={keyOf(l)} className="flex justify-between gap-3 text-sm">
              <span className="text-sand/90">
                <span className="font-bold text-cream">{l.qty}Ã—</span>{" "}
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
        <div className="mt-4 space-y-1.5 border-t border-cream/10 pt-4 text-sm">
          <div className="flex justify-between text-sand/90">
            <span>Subtotal</span>
            <span>{formatINR(total)}</span>
          </div>
          <div className="flex justify-between text-sand/90">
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
        <p className="mt-3 text-xs leading-relaxed text-sand/90">
          Free delivery over {formatINR(freeDeliveryAt)}. Prices verified on our
          server at checkout â€” what you see is what you pay.
        </p>
      </div>
    </div>
  );
}
