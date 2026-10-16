import LoginClient from "./LoginClient";

export const metadata = { title: "Log in — The Bite Tale" };

// Rendered per-request so ?next= redirects always land correctly.
export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  const next =
    typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//")
      ? sp.next.slice(0, 200)
      : "/";
  return (
    <div className="mx-auto grid max-w-6xl place-items-center px-4 py-16 sm:px-6">
      <LoginClient next={next} />
    </div>
  );
}
