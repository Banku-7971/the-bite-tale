"use client";

import { Turnstile } from "react-turnstile";

export default function Captcha({
  onToken,
  resetKey,
  action,
}: {
  onToken: (token: string | null) => void;
  resetKey: number;
  action?: string;
}) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
  if (!siteKey) {
    return (
      <p className="rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
        CAPTCHA keys missing — add them to env and redeploy.
      </p>
    );
  }
  return (
    <div className="flex justify-center">
      <Turnstile
        key={resetKey}
        sitekey={siteKey}
        action={action}
        onVerify={(t) => onToken(t)}
        onExpire={() => onToken(null)}
        onError={() => onToken(null)}
        refreshExpired="auto"
        theme="dark"
      />
    </div>
  );
}
