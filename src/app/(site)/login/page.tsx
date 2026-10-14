import { Suspense } from "react";
import LoginClient from "./LoginClient";

export const metadata = { title: "Log in — The Bite Tale" };

export default function LoginPage() {
  return (
    <div className="mx-auto grid max-w-6xl place-items-center px-4 py-16 sm:px-6">
      <Suspense
        fallback={
          <div className="w-full max-w-sm rounded-3xl border border-cream/10 bg-card p-8 text-center text-sm text-sand/60">
            Loading…
          </div>
        }
      >
        <LoginClient />
      </Suspense>
    </div>
  );
}
