"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Ban, Loader2, Printer } from "lucide-react";
import { cancelBill } from "../../actions";
import { updateOrderPaymentStatus } from "@/app/admin67/(panel)/orders/actions";

export default function BillTools({
  orderId,
  payStatus,
  cancelled,
}: {
  orderId: string;
  payStatus: string;
  cancelled: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);

  // ?print=1 (POS "Save & print") opens the print dialog automatically.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("print") !== "1") return;
    const t = setTimeout(() => window.print(), 500);
    return () => clearTimeout(t);
  }, []);

  function setPayment(ps: string) {
    setBusy(ps);
    startTransition(async () => {
      await updateOrderPaymentStatus(orderId, ps);
      setBusy(null);
      router.refresh();
    });
  }

  function voidBill() {
    const reason = window.prompt("Reason for voiding this bill?");
    if (reason === null) return;
    if (reason.trim().length < 4) {
      window.alert("Write a short reason (min 4 characters).");
      return;
    }
    setBusy("void");
    startTransition(async () => {
      const res = await cancelBill(orderId, reason);
      setBusy(null);
      if (!res.ok) window.alert(res.error ?? "Could not cancel.");
      router.refresh();
    });
  }

  return (
    <div className="no-print flex flex-wrap items-center justify-center gap-2">
      <Link
        href="/bills67/bills"
        className="flex items-center gap-1.5 rounded-full border border-cream/15 px-4 py-2 text-xs font-bold text-sand/70 transition hover:text-cream"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Bills
      </Link>
      <button
        onClick={() => window.print()}
        className="flex items-center gap-2 rounded-full bg-gold px-5 py-2 text-xs font-black text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 active:scale-95"
      >
        <Printer className="h-3.5 w-3.5" /> Print bill
      </button>
      <select
        value=""
        disabled={pending}
        onChange={(e) => e.target.value && setPayment(e.target.value)}
        aria-label="Settle payment"
        className="rounded-full border border-cream/15 bg-white/5 px-3 py-2 text-xs font-bold text-sand/80 outline-none focus:border-gold/60 disabled:opacity-50"
      >
        <option value="">Settle: {payStatus}…</option>
        <option value="paid">Mark paid</option>
        <option value="pending">Mark pending</option>
        <option value="unpaid">Mark unpaid</option>
      </select>
      {!cancelled && (
        <button
          onClick={voidBill}
          disabled={pending}
          className="flex items-center gap-1.5 rounded-full border border-cream/15 px-4 py-2 text-xs font-bold text-sand/60 transition hover:border-chili/50 hover:text-chili disabled:opacity-50"
        >
          <Ban className="h-3.5 w-3.5" /> Void
        </button>
      )}
      {pending && <Loader2 className="h-4 w-4 animate-spin text-gold" />}
    </div>
  );
}
