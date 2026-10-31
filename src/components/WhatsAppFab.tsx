import { DEFAULT_SETTINGS } from "@/lib/settings-shared";

// WhatsApp glyph (lucide dropped brand icons) — official green bubble,
// white logo, optional label that expands on desktop hover.
export default function WhatsAppFab({ phone }: { phone?: string }) {
  // Same number the footer and the Restaurant schema advertise, from
  // admin Settings. Fallback mirrors DEFAULT_SETTINGS.phone.
  const raw = phone ?? DEFAULT_SETTINGS.phone;
  // wa.me needs full international digits, no "+" and no spaces.
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`; // assume India
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(
    "Hi Bite Tale! I want to order — what's fresh today? 😋"
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with us on WhatsApp — ${raw}`}
      className="mcart-bar wa-fab fixed bottom-24 right-4 z-40 flex items-center gap-2.5 rounded-full bg-[#25d366] px-4 py-3.5 text-sm font-black text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.65)] transition hover:scale-105 hover:brightness-105 active:scale-95 sm:bottom-6 sm:right-6"
    >
      <svg viewBox="0 0 32 32" className="h-6 w-6 shrink-0 fill-white" aria-hidden="true">
        <path d="M16.002 3.2c-7.06 0-12.79 5.73-12.79 12.79 0 2.25.59 4.45 1.71 6.39L3.2 28.8l6.59-1.73a12.75 12.75 0 0 0 6.21 1.59h.01c7.06 0 12.79-5.73 12.79-12.79 0-3.42-1.33-6.63-3.75-9.04a12.7 12.7 0 0 0-9.05-3.63Zm0 23.19h-.01a10.6 10.6 0 0 1-5.4-1.48l-.39-.23-4.03 1.06 1.08-3.93-.25-.4a10.62 10.62 0 0 1-1.63-5.68c0-5.86 4.77-10.62 10.63-10.62 2.84 0 5.5 1.1 7.51 3.11a10.57 10.57 0 0 1 3.11 7.52c0 5.86-4.77 10.65-10.62 10.65Zm5.83-7.95c-.32-.16-1.94-.96-2.24-1.07-.3-.11-.52-.16-.74.16-.22.32-.84 1.07-1.03 1.29-.19.22-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.6-.96-.85-1.6-1.91-1.79-2.23-.19-.32-.02-.5.14-.66.14-.14.32-.38.48-.57.16-.19.22-.32.32-.54.11-.22.05-.41-.03-.57-.08-.16-.74-1.78-1.01-2.43-.27-.65-.53-.56-.74-.57h-.63c-.22 0-.57.08-.87.4-.3.32-1.15 1.12-1.15 2.74s1.17 3.18 1.34 3.4c.16.22 2.32 3.54 5.63 4.83 2.74 1.07 3.3.86 3.9.81.6-.05 1.93-.79 2.2-1.55.27-.76.27-1.42.19-1.55-.08-.13-.29-.21-.61-.37Z" />
      </svg>
      <span className="hidden sm:inline">Chat with us</span>
      <span className="sr-only sm:hidden">Chat with us on WhatsApp</span>
    </a>
  );
}
