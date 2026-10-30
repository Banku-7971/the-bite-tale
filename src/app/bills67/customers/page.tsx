import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/dishes";
import { ShoppingBag, Users } from "lucide-react";

export const metadata = { title: "Customers â€” POS" };

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const supabase = await createClient();

  let query = supabase
    .from("pos_customers")
    .select("*")
    .order("last_order_at", { ascending: false })
    .limit(500);
  if (/^[0-9]{3,}$/.test(q.replace(/\D/g, "")))
    query = query.eq("phone", q.replace(/\D/g, ""));
  else if (q.length >= 2) query = query.ilike("name", `%${q}%`);

  const { data: customers, error } = await query;
  const dbReady = !error;

  const totalSpend = (customers ?? []).reduce(
    (n, c) => n + Number(c.lifetime_value ?? 0),
    0
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black text-gold">Customers</h1>
          <p className="mt-1 text-sm text-sand/85">
            {customers?.length ?? 0} customers Â· {formatINR(totalSpend)} lifetime value
          </p>
        </div>
        <form className="flex gap-2" action="/bills67/customers">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name or phoneâ€¦"
            className="w-48 rounded-full border border-cream/15 bg-white/5 px-4 py-2 text-xs font-bold text-cream placeholder:text-sand/60 outline-none focus:border-gold/60"
          />
          <button
            type="submit"
            className="rounded-full border border-cream/15 px-4 py-2 text-xs font-bold text-sand/90 transition hover:text-cream"
          >
            Search
          </button>
        </form>
      </div>

      {!dbReady && (
        <div className="mt-4 rounded-2xl border border-chili/40 bg-chili/10 px-4 py-3 text-sm font-semibold text-chili">
          The customer view lives in the database â€” run supabase/bills67.sql in
          the SQL Editor first.
        </div>
      )}

      {dbReady && (customers ?? []).length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-cream/15 p-10 text-center text-sm text-sand/85">
          No customers yet â€” every bill you save builds this list automatically.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {(customers ?? []).map((c) => (
            <li
              key={c.phone}
              className="premium-card flex flex-wrap items-center gap-x-4 gap-y-2 p-4"
            >
              <div className="min-w-[180px] flex-1">
                <p className="text-sm font-bold text-cream">{c.name}</p>
                <p className="text-xs font-semibold text-sand/90">{c.phone}</p>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-sand/85">
                <Users className="h-3.5 w-3.5" />
                {c.order_count} {c.order_count === 1 ? "order" : "orders"}
              </div>
              <div className="text-right">
                <p className="font-display text-base font-black text-gold">
                  {formatINR(Number(c.lifetime_value ?? 0))}
                </p>
                <p className="text-[11px] text-sand/90">
                  last Â·{" "}
                  {new Date(c.last_order_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}
                </p>
              </div>
              <div className="flex gap-1.5">
                <Link
                  href={`/bills67/bills?phone=${c.phone}`}
                  className="rounded-full border border-cream/15 px-3 py-1.5 text-[11px] font-bold text-sand/90 transition hover:text-cream"
                >
                  Bills
                </Link>
                <Link
                  href={`/bills67?name=${encodeURIComponent(c.name)}&phone=${c.phone}`}
                  className="flex items-center gap-1 rounded-full border border-gold/40 px-3 py-1.5 text-[11px] font-bold text-gold transition hover:bg-gold/10"
                >
                  <ShoppingBag className="h-3 w-3" /> New bill
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
