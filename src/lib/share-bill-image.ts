"use client";

import { getFontEmbedCSS, toBlob } from "html-to-image";

export type ShareBillResult =
  | "shared"
  | "cancelled"
  | "downloaded"
  | "missing"
  | "error";

let fontCss: Promise<string> | null = null;
function cachedFontCss(node: HTMLElement): Promise<string> {
  if (!fontCss) fontCss = getFontEmbedCSS(node).catch(() => "");
  return fontCss;
}

export async function shareBillImage(nodeId = "bill"): Promise<ShareBillResult> {
  const node = document.getElementById(nodeId);
  if (!node) return "missing";

  const opts = { backgroundColor: "#ffffff", pixelRatio: 2 };

  let blob: Blob | null = null;
  const fonts = await cachedFontCss(node);
  try {
    blob = await toBlob(node, fonts ? { ...opts, fontEmbedCSS: fonts } : opts);
  } catch {
    try {
      blob = await toBlob(node, { ...opts, skipFonts: true });
    } catch {
      return "error";
    }
  }
  if (!blob) return "error";

  const file = new File([blob], "the-bite-tale-bill.png", { type: "image/png" });

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "The Bite Tale — Bill" });
      return "shared";
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return "cancelled";
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "the-bite-tale-bill.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "downloaded";
}

export function toast(msg: string) {
  const t = document.createElement("div");
  t.textContent = msg;
  Object.assign(t.style, {
    position: "fixed",
    bottom: "24px",
    left: "50%",
    transform: "translateX(-50%)",
    background: "#241a10",
    color: "#e8a33d",
    padding: "10px 18px",
    borderRadius: "999px",
    fontSize: "13px",
    fontWeight: 700,
    zIndex: 9999,
    boxShadow: "0 8px 30px rgba(0,0,0,.4)",
  });
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}
