import SuccessView from "./SuccessView";

export const metadata = {
  title: "Order confirmed — The Bite Tale",
};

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
    discount?: string;
    delivery?: string;
    dist?: string;
    coupon?: string;
    phone?: string;
  }>;
}) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  const dist = typeof sp.dist === "string" && sp.dist ? sp.dist : null;
  const phone =
    typeof sp.phone === "string" ? sp.phone.replace(/\D/g, "").slice(-10) : "";
  const subtotal = num(sp.subtotal);
  const discount = num(sp.discount);
  const delivery = num(sp.delivery);
  const total = num(sp.total) || subtotal - discount + delivery;
  const coupon =
    typeof sp.coupon === "string" ? sp.coupon.slice(0, 24) : "";

  return (
    <SuccessView
      id={id}
      total={total}
      subtotal={subtotal}
      discount={discount}
      coupon={coupon}
      delivery={delivery}
      hasDelivery={sp.delivery !== undefined}
      dist={dist}
      phone={/^[6-9][0-9]{9}$/.test(phone) ? phone : ""}
    />
  );
}
