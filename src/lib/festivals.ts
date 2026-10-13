// Festival engine — drives auto-themes, greetings, quotes & effects.
// DATES PINNED TO VERIFIED 2026 SOURCES (lunar dates drift every year,
// so this table must be refreshed when the 2027 panchang is published):
// - Durga Puja: Mahalaya Sat 10 Oct; Panchami 16, Shashthi 17, Saptami 18,
//   Ashtami 19, Nabami 20, Dashami 21 Oct (majority Bengal press + tithi math).
// - Kali Puja + Diwali (Lakshmi Puja): Sun 8 Nov; Dhanteras 6 Nov, Bhai Dooj 10 Nov.
// - Holi: Holika Dahan Tue 3 Mar, Dol/Rangwali Holi Wed 4 Mar.
// - Pohela Boishakh: 14 Apr (fixed, West Bengal). Christmas/New Year: fixed.

export type FestivalId =
  | "puja"
  | "diwali"
  | "holi"
  | "pohela"
  | "christmas"
  | "newyear";

export type FestivalState = {
  id: FestivalId | null;
  /** e.g. "Shubho Ashtami" — null when no festival. */
  greeting: string | null;
  /** e.g. "Maha Ashtami" — the exact day name, Puja season only. */
  dayName: string | null;
  /** Quote of the day (empty-cart, banner). */
  quote: string;
  /** Visual effect set. */
  fx: "petals" | "sparks" | "gulal" | "glow" | "snow" | "none";
};

type Window = { id: FestivalId; start: string; end: string }; // MM-DD, inclusive

const WINDOWS_2026: Window[] = [
  { id: "holi", start: "03-03", end: "03-04" },
  { id: "pohela", start: "04-14", end: "04-16" },
  { id: "puja", start: "10-10", end: "10-22" },
  { id: "diwali", start: "11-06", end: "11-10" },
  { id: "christmas", start: "12-24", end: "12-26" },
  { id: "newyear", start: "12-31", end: "01-02" },
];

const PUJA_DAYS: Record<string, { day: string; quote: string }> = {
  "10-10": {
    day: "Mahalaya",
    quote: "Shubho Mahalaya — Birendra Krishna Bhadra on the radio, Maa wakes.",
  },
  "10-11": { day: "Devi Paksha", quote: "Maa asche — shiuli falls, kaash sways, the countdown is on." },
  "10-12": { day: "Devi Paksha", quote: "Maa asche — pandal bamboo rises over Salt Lake." },
  "10-13": { day: "Devi Paksha", quote: "Maa asche — notun jama, purono adda, full pet pujo loading." },
  "10-14": { day: "Devi Paksha", quote: "Maa asche — dhaker baaje ekhon thekei." },
  "10-15": { day: "Devi Paksha", quote: "Maa asche — kal Panchami, alor malay shohor." },
  "10-16": { day: "Maha Panchami", quote: "Shubho Panchami — pandals unveil tonight." },
  "10-17": { day: "Maha Shashthi", quote: "Shubho Shashthi — Bodhon, the face unveils." },
  "10-18": { day: "Maha Saptami", quote: "Shubho Saptami — Nabapatrika snan at dawn." },
  "10-19": { day: "Maha Ashtami", quote: "Shubho Ashtami — pushpanjali in new saree-panjabi." },
  "10-20": { day: "Maha Nabami", quote: "Shubho Nabami — dhaak peaks, sandhya aarti glows." },
  "10-21": { day: "Vijaya Dashami", quote: "Shubho Dashami — sindoor khela. Asche bochor abar hobe." },
  "10-22": { day: "Bijoya", quote: "Shubho Bijoya — mishti mukh, boro-der pronam." },
};

const DIWALI_DAYS: Record<string, { day: string; quote: string }> = {
  "11-06": { day: "Dhanteras", quote: "Shubho Dhanteras — may your thali always overflow." },
  "11-07": { day: "Chhoti Diwali", quote: "Chhoti Diwali — diyas out, mithai out." },
  "11-08": { day: "Kali Puja · Deepavali", quote: "Shubho Kali Puja — light over darkness, spice over bland." },
  "11-09": { day: "Deepavali", quote: "Deepavali week — eat mithai like it is your job." },
  "11-10": { day: "Bhai Dooj", quote: "Shubho Bhai Dooj — phonta, mishti, aar bhalobasha." },
};

const HOLI_DAYS: Record<string, { day: string; quote: string }> = {
  "03-03": { day: "Holika Dahan", quote: "Holika Dahan — burn the evil, keep the appetite." },
  "03-04": { day: "Dol Purnima", quote: "Shubho Dol — bura na mano, mishti khao." },
};

const POhela_DAYS: Record<string, { day: string; quote: string }> = {
  "04-14": { day: "Pohela Boishakh", quote: "Shubho Noboborsho — notun bochor, notun swad." },
  "04-15": { day: "Noboborsho", quote: "Noboborsho week — haalkhata wishes, full-plate dreams." },
  "04-16": { day: "Noboborsho", quote: "Noboborsho week — mishti diye shuru hok." },
};

const XMAS_QUOTE = "Merry Christmas — fruitcake season is upon us.";
const NEWYEAR_QUOTE = "Happy New Year — notun bochor, notun khaabar.";

const DEFAULT_QUOTES = [
  "Khali thali? The wok is already hot.",
  "An empty cart is a story waiting for its bite.",
  "Hungry? That is the easy part.",
  "Your thali is a blank page. Fill it deliciously.",
  "Good food takes minutes. Great decisions take seconds.",
];

function inWindow(mmdd: string, w: Window): boolean {
  if (w.start <= w.end) return mmdd >= w.start && mmdd <= w.end;
  return mmdd >= w.start || mmdd <= w.end; // wraps New Year
}

/** YYYY-MM-DD + day-of-year in Asia/Kolkata (deterministic, SSR-safe). */
export function kolkataParts(now: Date): { key: string; mmdd: string; dayOfYear: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "01";
  const key = `${get("year")}-${get("month")}-${get("day")}`;
  const mmdd = `${get("month")}-${get("day")}`;
  const start = Date.UTC(Number(get("year")), 0, 0);
  const day = Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day")));
  return { key, mmdd, dayOfYear: Math.round((day - start) / 86400000) };
}

export function getFestivalState(now: Date): FestivalState {
  const { mmdd, dayOfYear } = kolkataParts(now);
  const win = WINDOWS_2026.find((w) => inWindow(mmdd, w));

  const fallback: FestivalState = {
    id: null,
    greeting: null,
    dayName: null,
    quote: DEFAULT_QUOTES[dayOfYear % DEFAULT_QUOTES.length],
    fx: "none",
  };
  if (!win) return fallback;

  if (win.id === "puja") {
    const d = PUJA_DAYS[mmdd];
    if (!d) return fallback;
    const isMahalaya = mmdd === "10-10";
    return {
      id: "puja",
      greeting: isMahalaya ? "Shubho Mahalaya" : mmdd === "10-22" ? "Shubho Bijoya" : "Shubho Sharadiya",
      dayName: d.day,
      quote: d.quote,
      fx: "petals",
    };
  }
  if (win.id === "diwali") {
    const d = DIWALI_DAYS[mmdd];
    if (!d) return fallback;
    return { id: "diwali", greeting: "Shubho Deepavali", dayName: d.day, quote: d.quote, fx: "sparks" };
  }
  if (win.id === "holi") {
    const d = HOLI_DAYS[mmdd];
    if (!d) return fallback;
    return { id: "holi", greeting: "Shubho Dol", dayName: d.day, quote: d.quote, fx: "gulal" };
  }
  if (win.id === "pohela") {
    const d = POhela_DAYS[mmdd];
    if (!d) return fallback;
    return { id: "pohela", greeting: "Shubho Noboborsho", dayName: d.day, quote: d.quote, fx: "glow" };
  }
  if (win.id === "christmas") {
    return { id: "christmas", greeting: "Merry Christmas", dayName: mmdd === "12-25" ? "Christmas Day" : "Christmas week", quote: XMAS_QUOTE, fx: "snow" };
  }
  // newyear
  return {
    id: "newyear",
    greeting: "Happy New Year",
    dayName: mmdd === "01-01" ? "New Year's Day" : "New Year week",
    quote: NEWYEAR_QUOTE,
    fx: "sparks",
  };
}
