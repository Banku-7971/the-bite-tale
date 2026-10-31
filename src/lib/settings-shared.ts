// Shared settings shape + defaults — safe to import anywhere
// (server components, client components). No cache directives here.
/** One contact row from the admin repeater. Row 1 is the primary — it
 *  powers the WhatsApp button, the footer headline and Google's schema. */
export type PhoneRow = {
  label: string;
  number: string;
};

export type SiteSettings = {
  /** Primary number = phones[0] (kept in sync for old readers). */
  phone: string;
  /** All numbers, in admin-defined order. Row 1 is the primary. */
  phones: PhoneRow[];
  address: string;
  hours: string;
  fssai: string;
  deliveryFee: number;
  freeDeliveryAt: number;
  announcement: string;
  kitchenLat: number;
  kitchenLng: number;
  baseKm: number;
  perKm: number;
  maxKm: number;
  /** Global kill switch — false means the kitchen is not taking orders. */
  acceptingOrders: boolean;
  /** Shown to customers while the kitchen is paused. */
  closedNote: string;
};

/** Digits for tel:/wa.me links — 10-digit numbers assume India (+91). */
export function telDigits(raw: string): string {
  const d = raw.replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
}

/** Primary number everywhere on the site (WhatsApp, footer, schema). */
export function primaryNumber(s: {
  phone?: string;
  phones?: PhoneRow[];
}): string {
  const first = s.phones?.[0]?.number?.trim();
  if (first) return first;
  return s.phone?.trim() || "";
}

export const DEFAULT_SETTINGS: SiteSettings = {
  phone: "+91 8584090990",
  phones: [{ label: "Orders / WhatsApp", number: "+91 8584090990" }],
  address: "23/A Haritaki Bagan Lane, Kolkata 700006",
  hours: "Open daily · 11 AM – 11 PM",
  fssai: "",
  deliveryFee: 29,
  freeDeliveryAt: 499,
  announcement: "",
  kitchenLat: 22.5854,
  kitchenLng: 88.3727,
  baseKm: 2,
  perKm: 8,
  maxKm: 12,
  acceptingOrders: true,
  closedNote: "",
};
