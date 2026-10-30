"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2, Users } from "lucide-react";
import { formatINR } from "@/lib/dishes";
import { createTable, deleteTable, updateTable } from "../actions";

export type TableRow = {
  id: string;
  label: string;
  seats: number;
  occupied: boolean;
  billId: string | null;
  customer: string | null;
  grand: number | null;
};

export default function TablesClient({
  rows,
  dbReady,
}: {
  rows: TableRow[];
  dbReady: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [seats, setSeats] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; label: string; seats: string } | null>(null);

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, key: string) {
    setBusy(key);
    setError(null);
    startTransition(async () => {
      const res = await fn();
      setBusy(null);
      if (!res.ok) setError(res.error ?? "Something went wrong.");
      else router.refresh();
    });
  }

  const occupiedCount = rows.filter((r) => r.occupied).length;

  return (
    <div>
      <div>
        <h1 className="font-display text-3xl font-black text-gold">Dine-in tables</h1>
        <p className="mt-1 text-sm text-sand/85">
          {rows.length} tables Â· {occupiedCount} occupied Â· a table frees up when
          its bill is settled (paid) or voided
        </p>
      </div>

      {!dbReady && (
        <div className="mt-4 rounded-2xl border border-chili/40 bg-chili/10 px-4 py-3 text-sm font-semibold text-chili">
          Tables live in the database â€” run supabase/bills67.sql in the SQL Editor first.
        </div>
      )}

      {/* add */}
      <div className="premium-card mt-5 flex flex-wrap items-center gap-2 p-4">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Table name (e.g. T1, Balcony 2)"
          className="min-w-[200px] flex-1 rounded-xl border border-cream/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/65 outline-none focus:border-gold/60"
        />
        <input
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          inputMode="numeric"
          placeholder="Seats"
          className="w-24 rounded-xl border border-cream/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-cream placeholder:text-sand/65 outline-none focus:border-gold/60"
        />
        <button
          onClick={() => {
            if (!label.trim()) return setError("Give the table a name.");
            run(() => createTable(label, Number(seats) || 2), "add");
            setLabel("");
            setSeats("");
          }}
          disabled={pending}
          className="flex items-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-sm font-black text-[#221809] transition hover:brightness-110 disabled:opacity-60"
        >
          {busy === "add" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add table
        </button>
        {error && <p className="w-full text-xs font-bold text-chili">{error}</p>}
      </div>

      {/* list */}
      {rows.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-cream/15 p-10 text-center text-sm text-sand/85">
          No tables yet â€” add your first one above.
        </p>
      ) : (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((t) => (
            <div
              key={t.id}
              className={`premium-card p-4 ${t.occupied ? "border-chili/40" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-xl font-black text-cream">{t.label}</p>
                  <p className="flex items-center gap-1 text-xs font-semibold text-sand/90">
                    <Users className="h-3 w-3" /> {t.seats} seats
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${
                    t.occupied
                      ? "bg-chili/15 text-chili"
                      : "bg-lime-500/15 text-lime-700"
                  }`}
                >
                  {t.occupied ? "Occupied" : "Free"}
                </span>
              </div>

              {t.occupied && t.billId && (
                <div className="mt-3 rounded-xl border border-chili/30 bg-chili/5 px-3 py-2 text-xs">
                  <p className="font-bold text-cream">{t.customer}</p>
                  <p className="font-black text-gold">{formatINR(t.grand ?? 0)} open</p>
                  <Link
                    href={`/bills67/bills/${t.billId}`}
                    className="mt-1 inline-block font-bold text-gold underline-offset-2 hover:underline"
                  >
                    Open bill â†’
                  </Link>
                </div>
              )}
              {t.occupied && !t.billId && (
                <div className="mt-3 rounded-xl border border-gold/30 bg-gold/5 px-3 py-2 text-xs">
                  <p className="font-bold text-gold">Held bill on this table</p>
                  <p className="mt-0.5 text-sand/85">
                    Resume it from the New bill screen.
                  </p>
                </div>
              )}

              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={() =>
                    setEditing({ id: t.id, label: t.label, seats: String(t.seats) })
                  }
                  className="rounded-full border border-cream/15 px-3 py-1.5 text-[11px] font-bold text-sand/90 transition hover:text-cream"
                >
                  Rename
                </button>
                <button
                  onClick={() => {
                    if (window.confirm(`Delete table "${t.label}"? Old bills keep their table name.`))
                      run(() => deleteTable(t.id), t.id);
                  }}
                  disabled={pending}
                  className="flex items-center gap-1 rounded-full border border-cream/15 px-3 py-1.5 text-[11px] font-bold text-sand/85 transition hover:border-chili/50 hover:text-chili disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
                {busy === t.id && <Loader2 className="h-3.5 w-3.5 animate-spin text-gold" />}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* rename modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-cream/15 bg-[#2a1e12] p-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <p className="font-display text-lg font-black text-cream">Rename table</p>
            <div className="mt-3 space-y-2">
              <input
                value={editing.label}
                onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                placeholder="Table name"
                className="w-full rounded-xl border border-cream/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-cream outline-none focus:border-gold/60"
              />
              <input
                value={editing.seats}
                onChange={(e) => setEditing({ ...editing, seats: e.target.value })}
                inputMode="numeric"
                placeholder="Seats"
                className="w-full rounded-xl border border-cream/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-cream outline-none focus:border-gold/60"
              />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  run(
                    () => updateTable(editing.id, editing.label, Number(editing.seats) || 2),
                    editing.id
                  );
                  setEditing(null);
                }}
                className="flex-1 rounded-2xl bg-gold py-3 text-sm font-black text-[#221809] transition hover:brightness-110"
              >
                Save
              </button>
              <button
                onClick={() => setEditing(null)}
                className="rounded-2xl border border-cream/15 px-4 text-sm font-bold text-sand/90"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
