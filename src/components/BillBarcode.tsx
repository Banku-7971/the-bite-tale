import { toSVG } from "bwip-js/node";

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
    return null;
  }
}
