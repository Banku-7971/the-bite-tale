import SuccessView from "./SuccessView";

export const metadata = {
  title: "Order confirmed — The Bite Tale",
};

// Rendered per-request so the fresh order id/total always show.
export const instant = false;

function num(v: string | string[] | undefined): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; total?: string; delivery?: string; dist?: string }>;
}) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  const dist = typeof sp.dist === "string" && sp.dist ? sp.dist : null;

  return (
    <SuccessView
      id={id}
      total={num(sp.total)}
      delivery={num(sp.delivery)}
      hasDelivery={sp.delivery !== undefined}
      dist={dist}
    />
  );
}
