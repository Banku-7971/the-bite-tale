import CouponsClient from "./CouponsClient";
import { listCoupons } from "./actions";

export const metadata = { title: "Coupons — Admin" };

export default async function CouponsPage() {
  const { coupons, error } = await listCoupons();

  return (
    <div>
      <h1 className="font-display text-3xl font-black">Coupons</h1>
      <p className="mt-1 text-sm text-sand/85">
        Generate discount codes for percent off, flat ₹ off, or delivery
        charges. Customers redeem them at checkout.
      </p>

      {error && (
        <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
          {error}
        </p>
      )}

      <div className="mt-6">
        <CouponsClient initialCoupons={coupons} />
      </div>
    </div>
  );
}
