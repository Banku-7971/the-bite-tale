import LoginClient from "./LoginClient";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata = { title: "Log in — The Bite Tale" };

export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const next = safeNextPath(typeof sp.next === "string" ? sp.next : "/");
  const initialError = typeof sp.error === "string" ? sp.error : undefined;
  return (
    <div className="mx-auto grid max-w-6xl place-items-center px-4 py-16 sm:px-6">
      <LoginClient next={next} initialError={initialError} />
    </div>
  );
}
