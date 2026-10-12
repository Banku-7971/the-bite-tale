import CheckoutClient from "./CheckoutClient";
import { getMenuItems } from "@/lib/menu";

export const metadata = {
  title: "Checkout — The Bite Tale",
  description: "Delivery details and cash/UPI payment for your Kolkata order.",
};

export default async function CheckoutPage() {
  const menu = await getMenuItems().catch(() => []);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
        Almost there
      </p>
      <h1 className="font-display mt-2 text-4xl font-black sm:text-5xl">
        Checkout
      </h1>
      <div className="mt-8">
        <CheckoutClient menu={menu} />
      </div>
    </div>
  );
}
