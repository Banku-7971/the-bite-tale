// Shared settings shape + defaults — safe to import anywhere
// (server components, client components). No cache directives here.
export type SiteSettings = {
  phone: string;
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
};

export const DEFAULT_SETTINGS: SiteSettings = {
  phone: "+91 98765 43210",
  address: "23/A Haritaki Bagan Lane, Kolkata 700006",
  hours: "Open daily · 11 AM – 11 PM",
  fssai: "[ADD YOUR NUMBER]",
  deliveryFee: 29,
  freeDeliveryAt: 499,
  announcement: "",
  kitchenLat: 22.5854,
  kitchenLng: 88.3727,
  baseKm: 2,
  perKm: 8,
  maxKm: 12,
};
