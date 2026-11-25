"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Link2,
  Loader2,
  QrCode as QrCodeIcon,
} from "lucide-react";

const inputCls =
  "w-full rounded-xl border border-cream/15 bg-night px-4 py-2.5 text-sm outline-none transition placeholder:text-sand/65 focus:border-gold/70";

const CANVAS_PX = 1024;

export default function QrClient({
  defaultUrl,
  presets,
}: {
  defaultUrl: string;
  presets: { label: string; url: string }[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [url, setUrl] = useState(defaultUrl);
  const [withLogo, setWithLogo] = useState(true);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [dataUrl, setDataUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [building, setBuilding] = useState(true);
  const [copied, setCopied] = useState(false);
  const bwipRef = useRef<any>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogo(img);
    img.src = "/logo.jpg";
  }, []);

  const draw = useCallback(
    async (text: string, showLogo: boolean, logoImg: HTMLImageElement | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const value = text.trim();
      if (!/^https?:\/\/.+/i.test(value)) {
        setError("Enter a full link starting with https://");
        return;
      }
      setBuilding(true);
      try {
        if (!bwipRef.current) {
          const mod = (await import("bwip-js/browser")) as unknown as {
            default?: { toCanvas: (...args: unknown[]) => unknown };
            toCanvas?: (...args: unknown[]) => unknown;
          };
          bwipRef.current = mod.default ?? mod;
        }
        const bwipjs = bwipRef.current;

        const tmp = document.createElement("canvas");
        bwipjs.toCanvas(tmp, {
          bcid: "qrcode",
          text: value,
          scale: 10,
          padding: 2,
          eclevel: "H",
        });

        canvas.width = CANVAS_PX;
        canvas.height = CANVAS_PX;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("no canvas context");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, CANVAS_PX, CANVAS_PX);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tmp, 0, 0, CANVAS_PX, CANVAS_PX);

        if (showLogo && logoImg) {
          const size = Math.round(CANVAS_PX * 0.22);
          const pad = Math.round(size * 0.09);
          const cx = CANVAS_PX / 2;
          const cy = CANVAS_PX / 2;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(cx, cy, size / 2 + pad, 0, Math.PI * 2);
          ctx.fill();
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(logoImg, cx - size / 2, cy - size / 2, size, size);
          ctx.restore();
        }

        setDataUrl(canvas.toDataURL("image/png"));
        setError(null);
      } catch (e) {
        setDataUrl("");
        setError(
          e instanceof Error && e.message
            ? `Could not build the QR: ${e.message}`
            : "Could not build the QR code."
        );
      } finally {
        setBuilding(false);
      }
    },
    []
  );

  useEffect(() => {
    const t = window.setTimeout(() => draw(url, withLogo, logo), 200);
    return () => window.clearTimeout(t);
  }, [url, withLogo, logo, draw]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Could not copy — select the link manually.");
    }
  }

  const fileName = `the-bite-tale-qr${
    url.trim() !== defaultUrl ? "-custom" : ""
  }.png`;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <div className="rounded-3xl border border-gold/25 bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Link2 className="h-5 w-5 text-gold" />
          <h2 className="font-display text-xl font-bold">What should it open?</h2>
        </div>

        <label className="mb-1.5 mt-5 block text-xs font-bold uppercase tracking-wider text-sand/85">
          Website link
        </label>
        <input
          className={inputCls}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://the-bite-tale.vercel.app"
          spellCheck={false}
          autoComplete="off"
        />

        <div className="mt-2 flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.url}
              type="button"
              onClick={() => setUrl(p.url)}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                url.trim() === p.url
                  ? "border-gold bg-gold/10 text-gold"
                  : "border-cream/15 text-sand/90 hover:border-cream/30"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <label className="mt-5 flex cursor-pointer items-center gap-2.5 rounded-xl border border-cream/15 px-4 py-3 text-sm font-semibold text-sand/90">
          <input
            type="checkbox"
            checked={withLogo}
            onChange={(e) => setWithLogo(e.target.checked)}
            className="h-4 w-4 accent-[#e9a319]"
          />
          Our logo in the middle
          <span className="ml-auto text-[11px] font-normal text-sand/80">
            Error correction: high
          </span>
        </label>

        <div className="mt-5 flex flex-wrap gap-2">
          <a
            href={dataUrl || undefined}
            download={fileName}
            aria-disabled={!dataUrl}
            className={`flex items-center gap-2 rounded-full px-6 py-3 text-sm font-black transition ${
              dataUrl
                ? "bg-gold text-[#221809] hover:brightness-110"
                : "pointer-events-none bg-cream/10 text-sand/70"
            }`}
          >
            <Download className="h-4 w-4" /> Download PNG
          </a>
          <button
            type="button"
            onClick={copyLink}
            className="flex items-center gap-2 rounded-full border border-cream/20 px-5 py-3 text-sm font-bold text-sand/90 transition hover:border-cream/35 hover:text-cream"
          >
            {copied ? (
              <Check className="h-4 w-4 text-leaf" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>

        {error && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili"
          >
            {error}
          </p>
        )}

        <div className="mt-6 space-y-2 border-t border-cream/10 pt-5 text-sm text-sand/90">
          <p className="font-bold text-cream">Where to use it</p>
          <p>• Sticker on every delivery bag and food box</p>
          <p>• Table cards and counter standees at the kitchen</p>
          <p>• Bill slip, visiting card, Instagram story</p>
          <p className="text-xs text-sand/80">
            1024×1024 PNG — sharp enough for print up to ~4 inches. Test-scan
            before printing a batch.
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-cream/10 bg-card p-5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sand/85">
          Live preview
        </p>
        <div className="mt-3 grid place-items-center rounded-2xl bg-white p-4">
          <canvas
            ref={canvasRef}
            width={CANVAS_PX}
            height={CANVAS_PX}
            className="h-auto w-full max-w-[280px]"
            aria-label="Website QR code preview"
          />
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-sand/85">
          <QrCodeIcon className="h-3.5 w-3.5" />
          {building ? (
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Building…
            </span>
          ) : (
            "Scan to open the site"
          )}
        </p>
      </div>
    </div>
  );
}
