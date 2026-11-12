export type PhoneRow = {
  label: string;
  number: string;
};

export type SiteSettings = {
  phone: string;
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
  acceptingOrders: boolean;
  closedNote: string;
};

export function telDigits(raw: string): string {
  const d = raw.replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
}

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
