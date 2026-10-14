import CheckoutClient from "./CheckoutClient";
import { getMenuItems } from "@/lib/menu";
import { DEFAULT_SETTINGS } from "@/lib/settings-shared";
import { getSiteSettings } from "@/lib/settings";

export const metadata = {
  title: "Checkout — The Bite Tale",
  description: "Delivery details and cash/UPI payment for your Kolkata order.",
};

export default async function CheckoutPage() {
  const [menu, settings] = await Promise.all([
    getMenuItems().catch(() => []),
    getSiteSettings().catch(() => DEFAULT_SETTINGS),
  ]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
        Almost there
      </p>
      <h1 className="font-display mt-2 text-4xl font-black sm:text-5xl">
        Checkout
      </h1>
      <div className="mt-8">
        <CheckoutClient
          menu={menu}
          deliveryFee={settings.deliveryFee}
          freeDeliveryAt={settings.freeDeliveryAt}
          zone={{
            kitchenLat: settings.kitchenLat,
            kitchenLng: settings.kitchenLng,
            baseFee: settings.deliveryFee,
            baseKm: settings.baseKm,
            perKm: settings.perKm,
            maxKm: settings.maxKm,
          }}
        />
      </div>
    </div>
  );
}
