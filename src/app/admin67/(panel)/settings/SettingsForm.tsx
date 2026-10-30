"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { saveSettings } from "./actions";
import type { SiteSettings } from "@/lib/settings-shared";

export default function SettingsForm({ initial }: { initial: SiteSettings }) {
  const [state, action, pending] = useActionState(
    async (_p: unknown, fd: FormData) => saveSettings(fd),
    { ok: false as boolean, error: undefined as string | undefined }
  );

  const inputCls =
    "mt-1.5 w-full rounded-xl border border-cream/20 bg-[#faf3e6] px-4 py-2.5 text-sm text-[#2b2118] outline-none transition placeholder:text-sand/60 focus:border-gold/70";
  const labelCls =
    "block text-xs font-bold uppercase tracking-wider text-sand/85";

  return (
    <form
      action={action}
      className="mt-6 max-w-2xl rounded-2xl border border-cream/10 bg-white p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelCls}>
          Phone number
          <input name="phone" required maxLength={30} defaultValue={initial.phone} className={inputCls} />
        </label>
        <label className={labelCls}>
          Opening hours
          <input name="hours" required maxLength={80} defaultValue={initial.hours} className={inputCls} />
        </label>
        <label className={`${labelCls} sm:col-span-2`}>
          Kitchen address
          <input name="address" required maxLength={200} defaultValue={initial.address} className={inputCls} />
        </label>
        <label className={labelCls}>
          FSSAI Lic. No.
          <input name="fssai" maxLength={30} defaultValue={initial.fssai} placeholder="Applied forâ€¦" className={inputCls} />
        </label>
        <label className={`${labelCls} sm:col-span-2`}>
          Announcement bar (empty = hidden)
          <input
            name="announcement"
            maxLength={160}
            defaultValue={initial.announcement}
            placeholder="e.g. Puja week: open till midnight!"
            className={inputCls}
          />
        </label>
        <label className={labelCls}>
          Delivery fee (â‚¹)
          <input
            name="delivery_fee"
            required
            inputMode="numeric"
            defaultValue={initial.deliveryFee}
            className={inputCls}
          />
        </label>
        <label className={labelCls}>
          Free delivery above (â‚¹)
          <input
            name="free_delivery_at"
            required
            inputMode="numeric"
            defaultValue={initial.freeDeliveryAt}
            className={inputCls}
          />
        </label>
      </div>

      <h2 className="font-display mt-8 text-lg font-bold text-[#2b2118]">
        Delivery zones <span className="text-xs font-normal text-sand/85">(base fee covers first X km, then â‚¹/km)</span>
      </h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <label className={labelCls}>
          Kitchen latitude
          <input name="kitchen_lat" required inputMode="decimal" defaultValue={initial.kitchenLat} className={inputCls} />
        </label>
        <label className={labelCls}>
          Kitchen longitude
          <input name="kitchen_lng" required inputMode="decimal" defaultValue={initial.kitchenLng} className={inputCls} />
        </label>
        <label className={labelCls}>
          Base km covered
          <input name="delivery_base_km" required inputMode="decimal" defaultValue={initial.baseKm} className={inputCls} />
        </label>
        <label className={labelCls}>
          â‚¹ per extra km
          <input name="delivery_per_km" required inputMode="numeric" defaultValue={initial.perKm} className={inputCls} />
        </label>
        <label className={`${labelCls} sm:col-span-2`}>
          Max delivery km (0 = no limit)
          <input name="delivery_max_km" required inputMode="numeric" defaultValue={initial.maxKm} className={inputCls} />
        </label>
      </div>

      {"error" in state && state.error && (
        <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
          {state.error}
        </p>
      )}
      {"ok" in state && state.ok && (
        <p className="mt-4 flex items-center gap-2 rounded-xl border border-lime-500/50 bg-lime-500/10 px-4 py-3 text-sm text-lime-700">
          <CheckCircle2 className="h-4 w-4" /> Saved â€” live across the site in a minute or two.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-5 flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 disabled:opacity-60"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        Save settings
      </button>
    </form>
  );
}
