"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Ban, Layers, Loader2, Printer, Share2, Shuffle } from "lucide-react";
import { cancelBill, transferTable } from "../../actions";
import { updateOrderPaymentStatus } from "@/app/admin67/(panel)/orders/actions";
import { shareBillImage, toast } from "@/lib/share-bill-image";

export default function BillTools({
  orderId,
  payStatus,
  cancelled,
  orderType,
  tableLabel,
  freeTables,
  tablesReady,
  splitN,
}: {
  orderId: string;
  payStatus: string;
  cancelled: boolean;
  orderType: string;
  tableLabel: string;
  freeTables: { label: string; seats: number }[];
  tablesReady: boolean;
  splitN: number | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [splitCount, setSplitCount] = useState(splitN ? String(splitN) : "");
  const [moveTo, setMoveTo] = useState("");
  const [sharing, setSharing] = useState(false);

  // ?print=1 (POS "Save & print") opens the print dialog automatically.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("print") !== "1") return;
    const t = setTimeout(() => window.print(), 500);
    return () => clearTimeout(t);
  }, []);

  // ?share=1 (share button on the Bills list) auto-opens the share sheet
  // with the bill photo once it has painted.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("share") !== "1") return;
    const t = setTimeout(async () => {
      setSharing(true);
      const r = await shareBillImage();
      setSharing(false);
      if (r === "downloaded") toast("Bill photo saved — check your downloads");
      if (r === "error" || r === "missing") toast("Could not create bill image");
      const url = new URL(window.location.href);
      url.searchParams.delete("share");
      window.history.replaceState(null, "", url.pathname + url.search);
    }, 800);
    return () => clearTimeout(t);
  }, []);

  async function shareBill() {
    setSharing(true);
    const r = await shareBillImage();
    setSharing(false);
    if (r === "shared") toast("Bill shared!");
    if (r === "downloaded") toast("Bill photo saved — check your downloads");
    if (r === "error" || r === "missing") toast("Could not create bill image");
  }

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

  function moveTable() {
    if (!moveTo) return;
    if (!window.confirm(`Move this bill to table ${moveTo}?`)) return;
    setBusy("move");
    startTransition(async () => {
      const res = await transferTable(orderId, moveTo);
      setBusy(null);
      if (!res.ok) window.alert(res.error ?? "Could not move the bill.");
      else setMoveTo("");
      router.refresh();
    });
  }

  function splitBill() {
    const n = Number(splitCount);
    if (!Number.isInteger(n) || n < 2 || n > 10) {
      window.alert("Split into 2–10 parts.");
      return;
    }
    router.push(`/bills67/bills/${orderId}?split=${n}`);
  }

  const canMove = orderType === "dine_in" && !cancelled && payStatus !== "paid";

  return (
    <div className="no-print flex flex-wrap items-center justify-center gap-2">
      <Link
        href="/bills67/bills"
        className="flex items-center gap-1.5 rounded-full border border-cream/15 px-4 py-2 text-xs font-bold text-sand/90 transition hover:text-cream"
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
        className="rounded-full border border-cream/15 bg-white/5 px-3 py-2 text-xs font-bold text-sand/90 outline-none focus:border-gold/60 disabled:opacity-50"
      >
        <option value="">Settle: {payStatus}…</option>
        <option value="paid">Mark paid</option>
        <option value="pending">Mark pending</option>
        <option value="unpaid">Mark unpaid</option>
      </select>

      {/* split bill */}
      <span className="flex items-center gap-1 rounded-full border border-cream/15 bg-white/5 px-2 py-1">
        <Layers className="h-3.5 w-3.5 text-sand/90" />
        <input
          value={splitCount}
          onChange={(e) => setSplitCount(e.target.value)}
          inputMode="numeric"
          placeholder="Split"
          aria-label="Split into N parts"
          className="w-12 bg-transparent px-1 text-xs font-bold text-cream placeholder:text-sand/65 outline-none"
        />
        <button
          onClick={splitBill}
          className="rounded-full px-2 py-1 text-[11px] font-black text-gold transition hover:bg-gold/10"
        >
          Go
        </button>
      </span>

      {/* move table (dine-in only) */}
      {canMove && tablesReady && freeTables.length > 0 && (
        <span className="flex items-center gap-1 rounded-full border border-cream/15 bg-white/5 px-2 py-1">
          <Shuffle className="h-3.5 w-3.5 text-sand/90" />
          {tableLabel && (
            <span className="text-[11px] font-bold text-gold">{tableLabel} →</span>
          )}
          <select
            value={moveTo}
            onChange={(e) => setMoveTo(e.target.value)}
            aria-label="Move to table"
            className="bg-transparent px-1 text-xs font-bold text-sand/90 outline-none"
          >
            <option value="">Move to…</option>
            {freeTables.map((t) => (
              <option key={t.label} value={t.label}>
                {t.label} ({t.seats}s)
              </option>
            ))}
          </select>
          <button
            onClick={moveTable}
            disabled={!moveTo || pending}
            className="rounded-full px-2 py-1 text-[11px] font-black text-gold transition hover:bg-gold/10 disabled:opacity-40"
          >
            Move
          </button>
        </span>
      )}

      {!cancelled && (
        <button
          onClick={voidBill}
          disabled={pending}
          className="flex items-center gap-1.5 rounded-full border border-cream/15 px-4 py-2 text-xs font-bold text-sand/85 transition hover:border-chili/50 hover:text-chili disabled:opacity-50"
        >
          <Ban className="h-3.5 w-3.5" /> Void
        </button>
      )}
      <button
        onClick={() => void shareBill()}
        disabled={sharing}
        className="flex items-center gap-1.5 rounded-full border border-cream/15 bg-white/5 px-3 py-2 text-xs font-bold text-sand/90 transition hover:bg-gold/10 hover:text-gold hover:border-gold/40 disabled:opacity-60"
        title="Share bill photo"
      >
        {sharing ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Share2 className="h-3.5 w-3.5" />
        )}
      </button>
      {pending && <Loader2 className="h-4 w-4 animate-spin text-gold" />}
    </div>
  );
}
