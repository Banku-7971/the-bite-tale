import { Suspense } from "react";
import SuccessView from "./SuccessView";

export const metadata = {
  title: "Order confirmed — The Bite Tale",
};

export default function OrderSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
          <p className="font-display text-2xl">Confirming your order…</p>
        </div>
      }
    >
      <SuccessView />
    </Suspense>
  );
}
