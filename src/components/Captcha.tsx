"use client";

import { Turnstile } from "react-turnstile";

// Checkbox CAPTCHA. `resetKey` remounts (resets) the widget — bump it
// whenever the server rejects the token.
export default function Captcha({
  onToken,
  resetKey,
}: {
  onToken: (token: string | null) => void;
  resetKey: number;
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
        onVerify={(t) => onToken(t)}
        onExpire={() => onToken(null)}
        onError={() => onToken(null)}
        refreshExpired="auto"
        theme="dark"
      />
    </div>
  );
}
