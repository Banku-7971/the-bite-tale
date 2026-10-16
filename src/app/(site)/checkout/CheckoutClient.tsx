"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Loader2, LogIn, MapPin, Navigation, Smartphone } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatINR, type MenuItem } from "@/lib/dishes";
import { haversineKm, quoteDelivery, type ZoneConfig } from "@/lib/distance";
import { createClient } from "@/lib/supabase/client";
import Captcha from "@/components/Captcha";
import { placeOrder } from "./actions";

type Coords = { lat: number; lng: number; label: string };

async function geocodeAddress(address: string): Promise<Coords | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(address + ", Kolkata")}`,
      { signal: ctrl.signal, headers: { Accept: "application/json" } }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const [hit] = await res.json();
    if (!hit) return null;
    const lat = Number(hit.lat);
    const lng = Number(hit.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng, label: String(hit.display_name).split(",").slice(0, 3).join(",") };
  } catch {
    return null;
  }
}

export default function CheckoutClient({
  menu,
  deliveryFee,
  freeDeliveryAt,
  zone,
}: {
  menu: MenuItem[];
  deliveryFee: number;
  freeDeliveryAt: number;
  zone: ZoneConfig;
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
    .map((l) => ({ ...l, item: byId.get(l.id) }))
    .filter((l) => l.item);
  const total = detailed.reduce(
    (n, l) => n + l.item!.price_inr * l.qty,
    0
  );
  // Distance fee (preview only — the server recomputes authoritatively).
  // Free delivery above the threshold always wins, with or without location.
  const distKm =
    coords === null
      ? null
      : Math.round(haversineKm(zone.kitchenLat, zone.kitchenLng, coords.lat, coords.lng) * 10) / 10;
  const zoneQuote = quoteDelivery(distKm, { ...zone, baseFee: deliveryFee });
  const delivery =
    total === 0 || total >= freeDeliveryAt
      ? 0
      : !zoneQuote.ok
        ? deliveryFee
        : zoneQuote.fee;
  const outsideZone = total > 0 && total < freeDeliveryAt && !zoneQuote.ok;
  const grand = total + delivery;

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
        setLocNote("Location locked — delivery fee updated.");
      },
      () => {
        setLocating(false);
        setLocNote("Location blocked — type your full address and we will find it.");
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
      // No GPS pin yet? Try the typed address once (fast, best-effort).
      let pt = coords;
      if (!pt && form.address.trim().length >= 10) {
        const found = await geocodeAddress(form.address);
        if (found) {
          pt = found;
          setCoords(found);
        }
      }
      // Only dishes that still exist (ignores stale saved IDs).
      const valid = detailed.map((l) => ({ id: l.id, qty: l.qty }));
      const res = await placeOrder({
        ...form,
        agreed,
        website,
        renderedAt,
        captcha: captchaToken,
        lat: pt?.lat,
        lng: pt?.lng,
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
        `/order/success?id=${res.orderId}&total=${res.total}&delivery=${res.deliveryFee ?? delivery}&dist=${res.distanceKm ?? distKm ?? ""}`
      );
    });
  }

  if (detailed.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-cream/15 p-12 text-center">
        <p className="font-display text-2xl">Your thali is empty</p>
        <p className="mt-2 text-sm text-sand/60">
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
    "w-full rounded-xl border border-cream/15 bg-night px-4 py-3 text-sm outline-none transition placeholder:text-sand/35 focus:border-gold/70";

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
        <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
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
                  : "Use my location (exact delivery fee)"}
            </button>
            <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-sand/55">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {coords
                ? `~${distKm ?? "?"} km away (${coords.label}). No GPS? Just type the full address — we look it up at checkout.`
                : "GPS gives the exact km fee. Without it we use your typed address, else the flat base fee."}
            </p>
            {locNote && (
              <p className="mt-1.5 text-xs font-semibold text-gold">{locNote}</p>
            )}
            {outsideZone && (
              <p className="mt-1.5 rounded-lg border border-chili/50 bg-chili/10 px-3 py-2 text-xs font-bold text-chili">
                That pin looks outside our delivery zone — try a closer address or call us.
              </p>
            )}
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
                      : "border-cream/15 text-sand/70 hover:border-cream/30"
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
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-sand/70">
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
          <Captcha onToken={setCaptchaToken} resetKey={captchaKey} />
        </div>
        {session === "out" && (
          <div className="mt-4 rounded-2xl border border-gold/40 bg-gold/5 p-4 text-center">
            <p className="text-sm font-bold">Log in to place your order</p>
            <p className="mt-1 text-xs text-sand/60">
              One account per thali — keeps spam and fake orders out. Your cart is saved.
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
          disabled={pending || !agreed || session !== "in"}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-4 font-bold text-[#221809] shadow-xl shadow-gold/25 transition hover:brightness-110 disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {pending ? "Placing order…" : `Place order · ${formatINR(grand)}`}
        </button>
      </div>

      {/* summary */}
      <div className="h-fit premium-card p-6">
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
        <div className="mt-4 space-y-1.5 border-t border-cream/10 pt-4 text-sm">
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
          Free delivery over {formatINR(freeDeliveryAt)}. Prices verified on our
          server at checkout —
          what you see is what you pay.
        </p>
      </div>
    </div>
  );
}
