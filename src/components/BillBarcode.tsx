import { toSVG } from "bwip-js/node";

/**
 * A real, scannable Code-128 barcode rendered as inline SVG on the server.
 * Encodes the bill's short ID (e.g. "2370EEB2") so any barcode-scanner app
 * or scanner gun can read the bill number straight off the printed receipt.
 * Inline SVG (no images/fonts) so it survives html-to-image photo capture
 * and printing. No UPI / payment behaviour — just the bill number.
 */
export default function BillBarcode({ code }: { code: string }) {
  try {
    const svg = toSVG({
      bcid: "code128",
      text: code,
      scale: 2,
      height: 8,
      includetext: false,
    });
    return (
      <div
        role="img"
        aria-label={`Bill barcode ${code}`}
        className="mx-auto mt-3 flex h-9 w-44 items-center justify-center rounded-lg bg-white p-1.5 shadow-sm [&>svg]:h-full [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  } catch {
    // Barcode generation should never fail for hex IDs, but never break a bill.
    return null;
  }
}
