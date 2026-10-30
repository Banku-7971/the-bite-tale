"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CalendarCheck, Loader2, Printer } from "lucide-react";
import { formatINR } from "@/lib/dishes";
import { saveDayClose } from "../actions";

export type CloseRow = {
  sale_date: string;
  opening_float: number;
  expected_cash: number;
  expected_upi: number;
  counted_cash: number;
  counted_upi: number;
  order_count: number;
  note: string;
  closed_at: string;
};

export default function DayCloseClient({
  date,
  today,
  dayCount,
  expectedCash,
  expectedUpi,
  existing,
  dbReady,
  history,
}: {
  date: string;
  today: string;
  dayCount: number;
  expectedCash: number;
  expectedUpi: number;
  existing: {
    opening_float: number;
    counted_cash: number;
    counted_upi: number;
    note: string;
  } | null;
  dbReady: boolean;
  history: CloseRow[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [openingFloat, setOpeningFloat] = useState(existing ? String(existing.opening_float || "") : "");
  const [countedCash, setCountedCash] = useState(existing ? String(existing.counted_cash || "") : "");
  const [countedUpi, setCountedUpi] = useState(existing ? String(existing.counted_upi || "") : "");
  const [note, setNote] = useState(existing?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const cashVar =
    countedCash.trim() === "" || !Number.isFinite(Number(countedCash))
      ? null
      : Math.round(Number(countedCash)) - expectedCash;
  const upiVar =
    countedUpi.trim() === "" || !Number.isFinite(Number(countedUpi))
      ? null
      : Math.round(Number(countedUpi)) - expectedUpi;

  function save() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await saveDayClose(
        date,
        Number(openingFloat) || 0,
        Number(countedCash) || 0,
        Number(countedUpi) || 0,
        note
      );
      if (!res.ok) return setError(res.error ?? "Could not save.");
      setSaved(true);
      router.refresh();
    });
  }

  function shiftDate(days: number) {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    router.push(`/bills67/day-close?date=${d.toISOString().slice(0, 10)}`);
  }

  const variance = (v: number | null) =>
    v === null ? "â€”" : v === 0 ? "âœ“ exact" : `${v > 0 ? "+" : "âˆ’"}${formatINR(Math.abs(v))}`;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black text-gold">Day close</h1>
          <p className="mt-1 text-sm text-sand/85">
            Z-report Â· count the cash, match the UPI, close the day
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => shiftDate(-1)}
            className="rounded-full border border-cream/15 px-3.5 py-2 text-xs font-bold text-sand/90 transition hover:text-cream"
          >
            â† Prev
          </button>
          <input
            type="date"
            value={date}
            onChange={(e) => router.push(`/bills67/day-close?date=${e.target.value}`)}
            className="rounded-full border border-cream/15 bg-white/5 px-4 py-2 text-xs font-bold text-cream outline-none focus:border-gold/60"
          />
          <button
            onClick={() => shiftDate(1)}
            disabled={date >= today}
            className="rounded-full border border-cream/15 px-3.5 py-2 text-xs font-bold text-sand/90 transition hover:text-cream disabled:opacity-40"
          >
            Next â†’
          </button>
        </div>
      </div>

      {!dbReady && (
        <div className="mt-4 rounded-2xl border border-chili/40 bg-chili/10 px-4 py-3 text-sm font-semibold text-chili">
          Day closes are stored in the database â€” run supabase/bills67.sql in
          the SQL Editor first.
        </div>
      )}

      <div id="bill" className="premium-card mt-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-display text-2xl font-black">Z-Report</p>
            <p className="text-sm text-sand/85">
              {date} Â· {dayCount} bills
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="no-print flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-xs font-black text-[#221809] transition hover:brightness-110"
          >
            <Printer className="h-3.5 w-3.5" /> Print Z-report
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-cream/10 bg-white/5 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-sand/90">
              Expected cash (COD)
            </p>
            <p className="font-display mt-1 text-3xl font-black text-gold">
              {formatINR(expectedCash)}
            </p>
          </div>
          <div className="rounded-2xl border border-cream/10 bg-white/5 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-sand/90">
              Expected UPI
            </p>
            <p className="font-display mt-1 text-3xl font-black text-gold">
              {formatINR(expectedUpi)}
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sand/90">
              Opening float â‚¹
            </span>
            <input
              value={openingFloat}
              onChange={(e) => setOpeningFloat(e.target.value)}
              inputMode="numeric"
              placeholder="0"
              className="mt-1 w-full rounded-xl border border-cream/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/65 outline-none focus:border-gold/60"
            />
          </label>
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sand/90">
              Counted cash â‚¹
            </span>
            <input
              value={countedCash}
              onChange={(e) => setCountedCash(e.target.value)}
              inputMode="numeric"
              placeholder={String(expectedCash)}
              className="mt-1 w-full rounded-xl border border-cream/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/65 outline-none focus:border-gold/60"
            />
            {cashVar !== null && (
              <span
                className={`mt-1 block text-[11px] font-bold ${
                  cashVar === 0 ? "text-lime-400" : "text-chili"
                }`}
              >
                {variance(cashVar)}
              </span>
            )}
          </label>
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sand/90">
              Counted UPI â‚¹
            </span>
            <input
              value={countedUpi}
              onChange={(e) => setCountedUpi(e.target.value)}
              inputMode="numeric"
              placeholder={String(expectedUpi)}
              className="mt-1 w-full rounded-xl border border-cream/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/65 outline-none focus:border-gold/60"
            />
            {upiVar !== null && (
              <span
                className={`mt-1 block text-[11px] font-bold ${
                  upiVar === 0 ? "text-lime-400" : "text-chili"
                }`}
              >
                {variance(upiVar)}
              </span>
            )}
          </label>
          <label className="block">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sand/90">
              Note
            </span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. â‚¹20 change float"
              className="mt-1 w-full rounded-xl border border-cream/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/65 outline-none focus:border-gold/60"
            />
          </label>
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-chili/50 bg-chili/10 px-3 py-2.5 text-xs font-bold text-chili">
            {error}
          </p>
        )}
        {saved && !error && (
          <p className="mt-3 rounded-xl border border-lime-500/40 bg-lime-500/10 px-3 py-2.5 text-xs font-bold text-lime-400">
            Day closed and saved.
          </p>
        )}

        <button
          onClick={save}
          disabled={pending}
          className="no-print mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gold py-3.5 text-sm font-black text-[#221809] transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarCheck className="h-4 w-4" />}
          {existing ? "Re-close this day" : "Close the day"}
        </button>
      </div>

      {/* history */}
      <div className="no-print mt-8">
        <h2 className="font-display text-lg font-bold">Last closes</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-sand/90">No closes yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-cream/10 text-[10px] uppercase text-sand/90">
                  <th className="pb-2">Date</th>
                  <th className="pb-2 text-right">Bills</th>
                  <th className="pb-2 text-right">Cash exp / count</th>
                  <th className="pb-2 text-right">UPI exp / count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream/5">
                {history.map((h) => {
                  const cv = h.counted_cash - h.expected_cash;
                  const uv = h.counted_upi - h.expected_upi;
                  return (
                    <tr
                      key={h.sale_date}
                      className="cursor-pointer text-sand/90 hover:text-cream"
                      onClick={() =>
                        router.push(`/bills67/day-close?date=${h.sale_date}`)
                      }
                    >
                      <td className="py-2 font-mono font-bold">{h.sale_date}</td>
                      <td className="py-2 text-right">{h.order_count}</td>
                      <td className="py-2 text-right">
                        {formatINR(h.expected_cash)} / {formatINR(h.counted_cash)}{" "}
                        <span className={cv === 0 ? "text-lime-400" : "text-chili"}>
                          ({cv === 0 ? "âœ“" : `${cv > 0 ? "+" : "âˆ’"}${formatINR(Math.abs(cv))}`})
                        </span>
                      </td>
                      <td className="py-2 text-right">
                        {formatINR(h.expected_upi)} / {formatINR(h.counted_upi)}{" "}
                        <span className={uv === 0 ? "text-lime-400" : "text-chili"}>
                          ({uv === 0 ? "âœ“" : `${uv > 0 ? "+" : "âˆ’"}${formatINR(Math.abs(uv))}`})
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
