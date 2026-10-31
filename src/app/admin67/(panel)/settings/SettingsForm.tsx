"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import { saveSettings } from "./actions";
import type { PhoneRow, SiteSettings } from "@/lib/settings-shared";

export default function SettingsForm({ initial }: { initial: SiteSettings }) {
  const [state, action, pending] = useActionState(
    async (_p: unknown, fd: FormData) => saveSettings(fd),
    { ok: false as boolean, error: undefined as string | undefined }
  );

  // Rows are seeded from the server's current values — row 1 is primary.
  const [phones, setPhones] = useState<PhoneRow[]>(
    initial.phones.length ? initial.phones : [{ label: "", number: "" }]
  );

  function setRow(i: number, patch: Partial<PhoneRow>) {
    setPhones((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function addRow() {
    if (phones.length >= 6) return; // 6 is plenty; avoids footer clutter
    setPhones((rows) => [...rows, { label: "", number: "" }]);
  }
  function removeRow(i: number) {
    setPhones((rows) => (rows.length <= 1 ? rows : rows.filter((_, idx) => idx !== i)));
  }

  const inputCls =
    "mt-1.5 w-full rounded-xl border border-cream/20 bg-[#faf3e6] px-4 py-2.5 text-sm text-[#2b2118] outline-none transition placeholder:text-sand/65 focus:border-gold/70";
  const labelCls =
    "block text-xs font-bold uppercase tracking-wider text-sand/85";

  return (
    <form
      action={action}
      className="mt-6 max-w-2xl rounded-2xl border border-cream/10 bg-white p-6"
    >
      {/* Repeater payload — plain fields get replaced by the rich UI below. */}
      <input type="hidden" name="phones" value={JSON.stringify(phones)} />

      <h2 className="font-display text-lg font-bold text-[#2b2118]">
        Phone numbers{" "}
        <span className="text-xs font-normal text-sand/85">
          (row 1 = WhatsApp button + footer headline; the rest are tap-to-call)
        </span>
      </h2>
      <div className="mt-3 space-y-3">
        {phones.map((row, i) => (
          <div
            key={i}
            className="flex items-end gap-2 rounded-xl border border-cream/15 bg-[#faf3e6]/40 p-3"
          >
            <label className={`${labelCls} w-32 shrink-0`}>
              Label
              <input
                value={row.label}
                onChange={(e) => setRow(i, { label: e.target.value })}
                placeholder={i === 0 ? "Orders / WhatsApp" : "Manager"}
                maxLength={30}
                className={`${inputCls} !mt-1`}
              />
            </label>
            <label className={`${labelCls} min-w-0 flex-1`}>
              Number
              <input
                value={row.number}
                onChange={(e) => setRow(i, { number: e.target.value })}
                placeholder={i === 0 ? "+91 8584090990" : "8584090991"}
                required={i === 0}
                maxLength={30}
                className={`${inputCls} !mt-1`}
              />
            </label>
            <button
              type="button"
              onClick={() => removeRow(i)}
              disabled={phones.length <= 1}
              className="mb-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-cream/20 text-sand/85 transition hover:border-chili/50 hover:text-chili disabled:opacity-30"
              aria-label={`Remove number ${i + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={addRow}
        disabled={phones.length >= 6}
        className="mt-3 flex items-center gap-1.5 rounded-full border border-dashed border-gold/50 px-4 py-2 text-xs font-bold text-gold transition hover:bg-gold/10 disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" /> Add another number
      </button>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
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
          <input name="fssai" maxLength={30} defaultValue={initial.fssai} placeholder="Applied for…" className={inputCls} />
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
          Delivery fee (₹)
          <input
            name="delivery_fee"
            required
            inputMode="numeric"
            defaultValue={initial.deliveryFee}
            className={inputCls}
          />
        </label>
        <label className={labelCls}>
          Free delivery above (₹)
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
        Delivery zones <span className="text-xs font-normal text-sand/85">(base fee covers first X km, then ₹/km)</span>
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
          ₹ per extra km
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
          <CheckCircle2 className="h-4 w-4" /> Saved — live across the site in a minute or two.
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
