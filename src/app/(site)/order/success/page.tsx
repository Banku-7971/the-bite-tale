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
  searchParams: Promise<{
    id?: string;
    total?: string;
    subtotal?: string;
    delivery?: string;
    dist?: string;
    phone?: string;
  }>;
}) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  const dist = typeof sp.dist === "string" && sp.dist ? sp.dist : null;
  const phone =
    typeof sp.phone === "string" ? sp.phone.replace(/\D/g, "").slice(-10) : "";
  const subtotal = num(sp.subtotal);
  const delivery = num(sp.delivery);
  const total = num(sp.total) || subtotal + delivery;

  return (
    <SuccessView
      id={id}
      total={total}
      subtotal={subtotal}
      delivery={delivery}
      hasDelivery={sp.delivery !== undefined}
      dist={dist}
      phone={/^[6-9][0-9]{9}$/.test(phone) ? phone : ""}
    />
  );
}
