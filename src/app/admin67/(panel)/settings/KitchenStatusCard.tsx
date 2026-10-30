"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, PauseCircle, PlayCircle } from "lucide-react";
import { setAcceptingOrders, setClosedNote } from "../status-actions";

/**
 * The big one: are we taking orders right now?
 * Flipping this pauses every incoming order across the whole site.
 */
export default function KitchenStatusCard({
  accepting,
  closedNote,
}: {
  accepting: boolean;
  closedNote: string;
}) {
  const [on, setOn] = useState(accepting);
  const [note, setNote] = useState(closedNote);
  const [savedNote, setSavedNote] = useState(closedNote);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !on;
    setOn(next);
    setMsg(null);
    startTransition(async () => {
      const res = await setAcceptingOrders(next);
      if (!res.ok) {
        setOn(!next);
        setMsg(res.error ?? "Could not update the kitchen status.");
        return;
      }
      setMsg(
        next
          ? "Kitchen is open â€” customers can order again."
          : "Kitchen paused â€” new orders are blocked."
      );
    });
  }

  function saveNote() {
    setMsg(null);
    startTransition(async () => {
      const res = await setClosedNote(note);
      if (!res.ok) {
        setMsg(res.error ?? "Could not save the note.");
        return;
      }
      setSavedNote(res.closedNote ?? note);
      setMsg("Note saved.");
    });
  }

  return (
    <div
      className={`mt-6 overflow-hidden rounded-2xl border-2 p-5 transition ${
        on ? "border-leaf/40 bg-leaf/5" : "border-chili/50 bg-chili/10"
      }`}
    >
      <div className="flex flex-wrap items-center gap-4">
        <span
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
            on ? "bg-leaf/20 text-leaf" : "bg-chili/25 text-chili"
          }`}
        >
          {on ? (
            <PlayCircle className="h-6 w-6" />
          ) : (
            <PauseCircle className="h-6 w-6" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-bold">
            {on ? "Taking orders" : "Orders paused"}
          </h2>
          <p className="mt-0.5 text-sm text-sand/85">
            {on
              ? "Customers can add to cart and place orders right now."
              : "The whole site is closed to new orders. Existing orders still flow."}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={on}
          onClick={toggle}
          disabled={pending}
          className={`relative h-9 w-16 shrink-0 rounded-full transition disabled:opacity-60 ${
            on ? "bg-leaf" : "bg-chili/70"
          }`}
        >
          <span
            className={`absolute top-1 h-7 w-7 rounded-full bg-white shadow-lg transition-all ${
              on ? "left-8" : "left-1"
            }`}
          />
        </button>
      </div>

      {!on && (
        <div className="mt-5 border-t border-chili/25 pt-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-sand/85">
            Message customers see while closed
            <div className="mt-1.5 flex gap-2">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={120}
                placeholder="e.g. Back at 5 PM â€” stock ran out!"
                className="w-full rounded-xl border border-cream/20 bg-[#faf3e6] px-4 py-2.5 text-sm text-[#2b2118] outline-none transition placeholder:text-sand/60 focus:border-gold/70"
              />
              <button
                type="button"
                onClick={saveNote}
                disabled={pending || note === savedNote}
                className="shrink-0 rounded-xl bg-gold px-5 text-sm font-bold text-[#221809] transition hover:brightness-110 disabled:opacity-50"
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
              </button>
            </div>
          </label>
        </div>
      )}

      {msg && (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-cream/15 bg-card px-4 py-3 text-sm font-semibold"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-leaf" /> {msg}
        </p>
      )}
    </div>
  );
}
