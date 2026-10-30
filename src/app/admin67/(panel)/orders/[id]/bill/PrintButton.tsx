"use client";

import { Printer, Share2 } from "lucide-react";

export default function PrintAndShare() {
  async function shareBill() {
    const url = window.location.origin + window.location.pathname;
    const title = `Bill — The Bite Tale`;
    const text = `Order from The Bite Tale: ${url}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // fall through
      }
    }
    await navigator.clipboard.writeText(url);
    const toast = document.createElement("div");
    toast.textContent = "Link copied!";
    Object.assign(toast.style, {
      position: "fixed",
      bottom: "24px",
      left: "50%",
      transform: "translateX(-50%)",
      background: "#1a1a1a",
      color: "#e8a33d",
      padding: "10px 18px",
      borderRadius: "999px",
      fontSize: "13px",
      fontWeight: 700,
      zIndex: 9999,
      boxShadow: "0 8px 30px rgba(0,0,0,.4)",
    });
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 1800);
  }

  return (
    <div className="no-print flex items-center gap-2">
      <button
        onClick={() => window.print()}
        className="flex items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 active:scale-95"
      >
        <Printer className="h-4 w-4" /> Print bill
      </button>
      <button
        onClick={shareBill}
        className="flex items-center gap-2 rounded-full border border-cream/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-sand/70 transition hover:bg-gold/10 hover:text-gold hover:border-gold/40"
        title="Share this bill"
      >
        <Share2 className="h-4 w-4" />
      </button>
    </div>
  );
}