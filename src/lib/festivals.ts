// Festival engine — drives auto-themes, greetings, quotes & effects.
//
// COVERAGE: 2026–2030 ("5 seasons"). Lunar dates drift yearly, so tables are
// per-year. SOURCES (verified Oct 2026):
// - Durga Puja day tables: drikpanchang year calendars (tithi labels) blended
//   with majority Bengal-press observance (Bodhon-eve = Panchami).
//   2026 press consensus kept verbatim (Panchami 16 … Dashami 21 Oct).
// - Mahalaya: 2026 Oct 10 (unanimous); 2027 Sep 29 (calendarlabs +
//   publicholidays); 2028 Sep 18 (publicholidays); 2029 Oct 7 (hindusphere +
//   prokerala + astrosage + drikpanchang); 2030 Sep 27 (drikpanchang).
// - Diwali main day (Lakshmi/Kali Puja): 2026 Nov 8; 2027 Oct 29; 2028 Oct 17;
//   2029 Nov 5 (prokerala + testbook over calendardate's Nov 12);
//   2030 Oct 26 (testbook, single source). Dhanteras = main−2,
//   Chhoti = main−1, Bhai Dooj = main+2 (structural, every year).
// - Holi: 2026 Dahan Mar 3 / Dol Mar 4; 2027 Dahan Mar 21 / Dol Mar 22;
//   2028 Dahan Mar 10 / Dol Mar 11; 2029 Dahan Feb 28 / Dol Mar 1 (majority;
//   Purnima straddles Feb 28–Mar 1); 2030 Dahan Mar 19 / Dol Mar 20.
// - Pohela Boishakh Apr 14–16, Christmas Dec 24–26, New Year Dec 31–Jan 2:
//   fixed Gregorian dates, all years.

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

type DayInfo = { day: string; quote: string };
type YearTable = {
  puja: Record<string, DayInfo>; // MM-DD -> day (incl. Mahalaya + Bijoya)
  diwali: Record<string, DayInfo>;
  holi: Record<string, DayInfo>;
};

// ── Shared quotes (same greeting every year is correct — these are wishes) ──
const Q = {
  mahalaya: "Shubho Mahalaya — Birendra Krishna Bhadra on the radio, Maa wakes.",
  panchami: "Shubho Panchami — pandals unveil tonight.",
  shashthi: "Shubho Shashthi — Bodhon, the face unveils.",
  saptami: "Shubho Saptami — Nabapatrika snan at dawn.",
  ashtami: "Shubho Ashtami — pushpanjali in new saree-panjabi.",
  ashtamiSandhi: "Maha Ashtami — Sandhi Puja at the thithi junction.",
  nabami: "Shubho Nabami — dhaak peaks, sandhya aarti glows.",
  dashami: "Shubho Dashami — sindoor khela. Asche bochor abar hobe.",
  bijoya: "Shubho Bijoya — mishti mukh, boro-der pronam.",
  dhanteras: "Shubho Dhanteras — may your thali always overflow.",
  chhoti: "Chhoti Diwali — diyas out, mithai out.",
  kali: "Shubho Kali Puja — light over darkness, spice over bland.",
  diwaliDay: "Deepavali week — eat mithai like it is your job.",
  bhaiDooj: "Shubho Bhai Dooj — phonta, mishti, aar bhalobasha.",
  dahan: "Holika Dahan — burn the evil, keep the appetite.",
  dol: "Shubho Dol — bura na mano, mishti khao.",
  noboborsho: "Shubho Noboborsho — notun bochor, notun swad.",
  noboborshoWeek: "Noboborsho week — haalkhata wishes, full-plate dreams.",
  xmas: "Merry Christmas — fruitcake season is upon us.",
  newyear: "Happy New Year — notun bochor, notun khaabar.",
};

// Maa-asche countdown pool (generic across years, rotated by date).
const MAA_ASCHE = [
  "Maa asche — shiuli falls, kaash sways, the countdown is on.",
  "Maa asche — pandal bamboo rises over Salt Lake.",
  "Maa asche — notun jama, purono adda, full pet pujo loading.",
  "Maa asche — dhaker baaje ekhon thekei.",
  "Maa asche — alor malay shohor, khaabarer gondhe bhora.",
];

const XMAS_QUOTE = Q.xmas;
const NEWYEAR_QUOTE = Q.newyear;

const DEFAULT_QUOTES = [
  "Khali thali? The wok is already hot.",
  "An empty cart is a story waiting for its bite.",
  "Hungry? That is the easy part.",
  "Your thali is a blank page. Fill it deliciously.",
  "Good food takes minutes. Great decisions take seconds.",
];

// ── 2026 (kept verbatim — live & press-verified) ──
const Y2026: YearTable = {
  puja: {
    "10-10": { day: "Mahalaya", quote: Q.mahalaya },
    "10-11": { day: "Devi Paksha", quote: "Maa asche — shiuli falls, kaash sways, the countdown is on." },
    "10-12": { day: "Devi Paksha", quote: "Maa asche — pandal bamboo rises over Salt Lake." },
    "10-13": { day: "Devi Paksha", quote: "Maa asche — notun jama, purono adda, full pet pujo loading." },
    "10-14": { day: "Devi Paksha", quote: "Maa asche — dhaker baaje ekhon thekei." },
    "10-15": { day: "Devi Paksha", quote: "Maa asche — kal Panchami, alor malay shohor." },
    "10-16": { day: "Maha Panchami", quote: Q.panchami },
    "10-17": { day: "Maha Shashthi", quote: Q.shashthi },
    "10-18": { day: "Maha Saptami", quote: Q.saptami },
    "10-19": { day: "Maha Ashtami", quote: Q.ashtami },
    "10-20": { day: "Maha Nabami", quote: Q.nabami },
    "10-21": { day: "Vijaya Dashami", quote: Q.dashami },
    "10-22": { day: "Bijoya", quote: Q.bijoya },
  },
  diwali: {
    "11-06": { day: "Dhanteras", quote: Q.dhanteras },
    "11-07": { day: "Chhoti Diwali", quote: Q.chhoti },
    "11-08": { day: "Kali Puja · Deepavali", quote: Q.kali },
    "11-09": { day: "Deepavali", quote: Q.diwaliDay },
    "11-10": { day: "Bhai Dooj", quote: Q.bhaiDooj },
  },
  holi: {
    "03-03": { day: "Holika Dahan", quote: Q.dahan },
    "03-04": { day: "Dol Purnima", quote: Q.dol },
  },
};

// ── 2027 ──
const Y2027: YearTable = {
  puja: {
    "09-29": { day: "Mahalaya", quote: Q.mahalaya },
    "09-30": { day: "Devi Paksha", quote: MAA_ASCHE[0] },
    "10-01": { day: "Devi Paksha", quote: MAA_ASCHE[1] },
    "10-02": { day: "Devi Paksha", quote: MAA_ASCHE[2] },
    "10-03": { day: "Devi Paksha", quote: MAA_ASCHE[3] },
    "10-04": { day: "Maha Panchami", quote: Q.panchami },
    "10-05": { day: "Maha Shashthi", quote: Q.shashthi },
    "10-06": { day: "Maha Saptami", quote: Q.saptami },
    "10-07": { day: "Maha Ashtami", quote: Q.ashtami },
    "10-08": { day: "Maha Ashtami · Sandhi Puja", quote: Q.ashtamiSandhi },
    "10-09": { day: "Maha Nabami", quote: Q.nabami },
    "10-10": { day: "Vijaya Dashami", quote: Q.dashami },
    "10-11": { day: "Bijoya", quote: Q.bijoya },
  },
  diwali: {
    "10-27": { day: "Dhanteras", quote: Q.dhanteras },
    "10-28": { day: "Chhoti Diwali", quote: Q.chhoti },
    "10-29": { day: "Kali Puja · Deepavali", quote: Q.kali },
    "10-30": { day: "Deepavali", quote: Q.diwaliDay },
    "10-31": { day: "Bhai Dooj", quote: Q.bhaiDooj },
  },
  holi: {
    "03-21": { day: "Holika Dahan", quote: Q.dahan },
    "03-22": { day: "Dol Purnima", quote: Q.dol },
  },
};

// ── 2028 ──
const Y2028: YearTable = {
  puja: {
    "09-18": { day: "Mahalaya", quote: Q.mahalaya },
    "09-19": { day: "Devi Paksha", quote: MAA_ASCHE[0] },
    "09-20": { day: "Devi Paksha", quote: MAA_ASCHE[1] },
    "09-21": { day: "Devi Paksha", quote: MAA_ASCHE[2] },
    "09-22": { day: "Devi Paksha", quote: MAA_ASCHE[4] },
    "09-23": { day: "Maha Panchami", quote: Q.panchami },
    "09-24": { day: "Maha Shashthi", quote: Q.shashthi },
    "09-25": { day: "Maha Saptami", quote: Q.saptami },
    "09-26": { day: "Maha Ashtami", quote: Q.ashtami },
    "09-27": { day: "Maha Nabami", quote: Q.nabami },
    "09-28": { day: "Vijaya Dashami", quote: Q.dashami },
    "09-29": { day: "Bijoya", quote: Q.bijoya },
  },
  diwali: {
    "10-15": { day: "Dhanteras", quote: Q.dhanteras },
    "10-16": { day: "Chhoti Diwali", quote: Q.chhoti },
    "10-17": { day: "Kali Puja · Deepavali", quote: Q.kali },
    "10-18": { day: "Deepavali", quote: Q.diwaliDay },
    "10-19": { day: "Bhai Dooj", quote: Q.bhaiDooj },
  },
  holi: {
    "03-10": { day: "Holika Dahan", quote: Q.dahan },
    "03-11": { day: "Dol Purnima", quote: Q.dol },
  },
};

// ── 2029 ──
const Y2029: YearTable = {
  puja: {
    "10-07": { day: "Mahalaya", quote: Q.mahalaya },
    "10-08": { day: "Devi Paksha", quote: MAA_ASCHE[0] },
    "10-09": { day: "Devi Paksha", quote: MAA_ASCHE[1] },
    "10-10": { day: "Devi Paksha", quote: MAA_ASCHE[2] },
    "10-11": { day: "Devi Paksha", quote: MAA_ASCHE[4] },
    "10-12": { day: "Maha Panchami", quote: Q.panchami },
    "10-13": { day: "Maha Shashthi", quote: Q.shashthi },
    "10-14": { day: "Maha Ashtami", quote: Q.ashtami },
    "10-15": { day: "Maha Nabami", quote: Q.nabami },
    "10-16": { day: "Vijaya Dashami", quote: Q.dashami },
    "10-17": { day: "Bijoya", quote: Q.bijoya },
  },
  diwali: {
    "11-03": { day: "Dhanteras", quote: Q.dhanteras },
    "11-04": { day: "Chhoti Diwali", quote: Q.chhoti },
    "11-05": { day: "Kali Puja · Deepavali", quote: Q.kali },
    "11-06": { day: "Deepavali", quote: Q.diwaliDay },
    "11-07": { day: "Bhai Dooj", quote: Q.bhaiDooj },
  },
  holi: {
    "02-28": { day: "Holika Dahan", quote: Q.dahan },
    "03-01": { day: "Dol Purnima", quote: Q.dol },
  },
};

// ── 2030 ──
const Y2030: YearTable = {
  puja: {
    "09-27": { day: "Mahalaya", quote: Q.mahalaya },
    "09-28": { day: "Devi Paksha", quote: MAA_ASCHE[0] },
    "09-29": { day: "Devi Paksha", quote: MAA_ASCHE[1] },
    "09-30": { day: "Devi Paksha", quote: MAA_ASCHE[2] },
    "10-01": { day: "Maha Panchami", quote: Q.panchami },
    "10-02": { day: "Maha Shashthi", quote: Q.shashthi },
    "10-03": { day: "Maha Saptami", quote: Q.saptami },
    "10-04": { day: "Maha Ashtami", quote: Q.ashtami },
    "10-05": { day: "Maha Nabami", quote: Q.nabami },
    "10-06": { day: "Vijaya Dashami", quote: Q.dashami },
    "10-07": { day: "Bijoya", quote: Q.bijoya },
  },
  diwali: {
    "10-24": { day: "Dhanteras", quote: Q.dhanteras },
    "10-25": { day: "Chhoti Diwali", quote: Q.chhoti },
    "10-26": { day: "Kali Puja · Deepavali", quote: Q.kali },
    "10-27": { day: "Deepavali", quote: Q.diwaliDay },
    "10-28": { day: "Bhai Dooj", quote: Q.bhaiDooj },
  },
  holi: {
    "03-19": { day: "Holika Dahan", quote: Q.dahan },
    "03-20": { day: "Dol Purnima", quote: Q.dol },
  },
};

const YEARS: Record<string, YearTable> = {
  "2026": Y2026,
  "2027": Y2027,
  "2028": Y2028,
  "2029": Y2029,
  "2030": Y2030,
};

const POHELA: Record<string, DayInfo> = {
  "04-14": { day: "Pohela Boishakh", quote: Q.noboborsho },
  "04-15": { day: "Noboborsho", quote: Q.noboborshoWeek },
  "04-16": { day: "Noboborsho", quote: Q.noboborshoWeek },
};

/** YYYY-MM-DD + MM-DD + day-of-year in Asia/Kolkata (deterministic, SSR-safe). */
export function kolkataParts(now: Date): {
  key: string;
  year: string;
  mmdd: string;
  dayOfYear: number;
} {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "01";
  const year = get("year");
  const key = `${year}-${get("month")}-${get("day")}`;
  const mmdd = `${get("month")}-${get("day")}`;
  const start = Date.UTC(Number(year), 0, 0);
  const day = Date.UTC(Number(year), Number(get("month")) - 1, Number(get("day")));
  return { key, year, mmdd, dayOfYear: Math.round((day - start) / 86400000) };
}

export function getFestivalState(now: Date): FestivalState {
  const { year, mmdd, dayOfYear } = kolkataParts(now);
  const fallback: FestivalState = {
    id: null,
    greeting: null,
    dayName: null,
    quote: DEFAULT_QUOTES[dayOfYear % DEFAULT_QUOTES.length],
    fx: "none",
  };

  // Fixed Gregorian festivals (every year).
  if (mmdd >= "12-24" && mmdd <= "12-26")
    return {
      id: "christmas",
      greeting: "Merry Christmas",
      dayName: mmdd === "12-25" ? "Christmas Day" : "Christmas week",
      quote: XMAS_QUOTE,
      fx: "snow",
    };
  if (mmdd >= "12-31" || mmdd <= "01-02")
    return {
      id: "newyear",
      greeting: "Happy New Year",
      dayName: mmdd === "01-01" ? "New Year's Day" : "New Year week",
      quote: NEWYEAR_QUOTE,
      fx: "sparks",
    };
  const pohela = POHELA[mmdd];
  if (pohela)
    return {
      id: "pohela",
      greeting: "Shubho Noboborsho",
      dayName: pohela.day,
      quote: pohela.quote,
      fx: "glow",
    };

  // Lunar tables (per-year).
  const table = YEARS[year];
  if (!table) return fallback;

  const p = table.puja[mmdd];
  if (p) {
    const isMahalaya = p.day === "Mahalaya";
    const isBijoya = p.day === "Bijoya";
    return {
      id: "puja",
      greeting: isMahalaya
        ? "Shubho Mahalaya"
        : isBijoya
          ? "Shubho Bijoya"
          : "Shubho Sharadiya",
      dayName: p.day,
      quote: p.quote,
      fx: "petals",
    };
  }
  const d = table.diwali[mmdd];
  if (d)
    return {
      id: "diwali",
      greeting: "Shubho Deepavali",
      dayName: d.day,
      quote: d.quote,
      fx: "sparks",
    };
  const h = table.holi[mmdd];
  if (h)
    return {
      id: "holi",
      greeting: "Shubho Dol",
      dayName: h.day,
      quote: h.quote,
      fx: "gulal",
    };
  return fallback;
}
