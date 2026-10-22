"use client";

import { useState, useTransition } from "react";
import { Loader2, PauseCircle, PlayCircle } from "lucide-react";
import { setAcceptingOrders } from "./status-actions";

/**
 * The kitchen kill switch — one tap to pause every incoming order or
 * resume them. Lives in the admin sidebar so it is always one click away.
 */
export default function KitchenToggle({
  accepting,
  compact = false,
}: {
  accepting: boolean;
  compact?: boolean;
}) {
  const [state, setState] = useState(accepting);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !state;
    setState(next); // optimistic — the action revalidates on success
    startTransition(async () => {
      const res = await setAcceptingOrders(next);
      if (!res.ok) {
        setState(!next); // roll back
        return;
      }
      setState(res.accepting ?? next);
    });
  }

  if (compact) {
    return (
      <button
        onClick={toggle}
        disabled={pending}
        aria-pressed={state}
        title={
          state
            ? "Orders are open — tap to pause the kitchen"
            : "Orders are paused — tap to resume"
        }
        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold transition disabled:opacity-60 ${
          state
            ? "bg-leaf/15 text-leaf hover:bg-leaf/25"
            : "bg-chili/20 text-chili hover:bg-chili/30"
        }`}
      >
        {pending ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
        ) : state ? (
          <PlayCircle className="h-4 w-4 shrink-0" />
        ) : (
          <PauseCircle className="h-4 w-4 shrink-0" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-medium uppercase tracking-wider opacity-70">
            Kitchen
          </span>
          <span className="block truncate">
            {state ? "Taking orders" : "Orders paused"}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`relative h-5 w-9 shrink-0 rounded-full transition ${
            state ? "bg-leaf/70" : "bg-chili/60"
          }`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
              state ? "left-[18px]" : "left-0.5"
            }`}
          />
        </span>
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      disabled={pending}
      aria-pressed={state}
      className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition disabled:opacity-60 ${
        state
          ? "bg-leaf/15 text-leaf hover:bg-leaf/25"
          : "bg-chili/20 text-chili hover:bg-chili/30"
      }`}
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : state ? (
        <PlayCircle className="h-4 w-4" />
      ) : (
        <PauseCircle className="h-4 w-4" />
      )}
      {state ? "Taking orders — tap to pause" : "Paused — tap to resume"}
    </button>
  );
}
