"use client";

import { useState } from "react";
import { Loader2, Printer, Share2 } from "lucide-react";
import { shareBillImage, toast } from "@/lib/share-bill-image";

export default function PrintAndShare() {
  const [sharing, setSharing] = useState(false);

  async function shareBill() {
    setSharing(true);
    const r = await shareBillImage();
    setSharing(false);
    if (r === "shared") toast("Bill shared!");
    if (r === "downloaded") toast("Bill photo saved — check your downloads");
    if (r === "error" || r === "missing") toast("Could not create bill image");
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
        onClick={() => void shareBill()}
        disabled={sharing}
        className="flex items-center gap-2 rounded-full border border-cream/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-sand/90 transition hover:bg-gold/10 hover:text-gold hover:border-gold/40 disabled:opacity-60"
        title="Share bill photo"
      >
        {sharing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Share2 className="h-4 w-4" />
        )}
      </button>
    </div>
  );
}
