"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="no-print flex items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 active:scale-95"
    >
      <Printer className="h-4 w-4" /> Print bill
    </button>
  );
}
