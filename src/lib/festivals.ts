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
  | "newyear"
  | "saraswati"
  | "national";

export type FestivalState = {
  id: FestivalId | null;
  /** e.g. "Shubho Ashtami" — null when no festival. */
  greeting: string | null;
  /** e.g. "Maha Ashtami" — the exact day name, Puja season only. */
  dayName: string | null;
  /** Quote of the moment (server-picked). */
  quote: string;
  /** Full rotation pool (client cycles through these). */
  pool: string[];
  /** 5-minute wall-clock bucket (server time — everyone agrees). */
  bucket: number;
  /** IST time of day (server time). */
  daypart: "Morning" | "Noon" | "Afternoon" | "Evening" | "Night";
  /** Visual effect set. */
  fx: "petals" | "sparks" | "gulal" | "glow" | "snow" | "none";
};

type DayInfo = { day: string; quote: string };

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

// Rotating pools (10-minute buckets — see getFestivalState).
const MAA_ASCHE_POOL = [
  "Maa asche — shiuli falls, kaash sways, the countdown is on.",
  "Maa asche — pandal bamboo rises over Kolkata.",
  "Maa asche — notun jama, purono adda, full pet pujo loading.",
  "Maa asche — dhaker baaje ekhon thekei.",
  "Maa asche — alor malay shohor, khaabarer gondhe bhora.",
];
const PUJA_POOL = [
  "Pujo mane pet-pujo. Khali thali cholbe na.",
  "Dhaak bajche, pet dakche — order kore fel.",
  "Pandal-hopping fuel: ekta sandwich, ekta hashi.",
  "Ebar Pujoy pet-pujo first, diet pore.",
  "Bhog khabe? Age cart bhoro.",
  "Dhunuchi nacher age pet-pujo.",
  "Pandal line-e khide? Amader daak dao.",
];
const DIWALI_POOL = [
  "Mithai chara Deepavali? Impossible.",
  "Diya jaliye, cart bhore fel.",
  "Ebar Diwali te pet-pujo first.",
  "Pataka kom, pakora beshi.",
  "Shubho Deepavali — order e aloi alo.",
];
const HOLI_POOL = [
  "Rong laguk, khabar o laguk.",
  "Bura na mano — khali thali mano na.",
  "Rong khela sheshe khide — amra achhi.",
  "Abeer makho, bowl khao.",
];
const POhela_POOL = [
  "Notun bochore khali thali? Cholbe na.",
  "Haalkhatar age pet-khata.",
  "Panta-ilish pore, age maggie.",
  "Boishakhi khide? Solved.",
];
const XMAS_POOL = [
  "Santa checks his list twice. Your cart? Zero times.",
  "Fruitcake can wait. Maggie cannot.",
  "Cake katbe? Age pet pujo.",
  "Santa-r jhola khali, tomar cart khali?",
];
const NEWYEAR_POOL = [
  "New year, same khide.",
  "Resolution #1: never an empty thali.",
  "Notun bochorer prothom order?",
  "Calendar bodleche, khide bodlayni.",
];
const SARASWATI_POOL = [
  "Shubho Saraswati Puja — bidya + pet-pujo, perfect balance.",
  "Holud saree, kul-er achar, ar ekta bowl.",
  "Maa Saraswati ke pronam, pet ke khabar.",
];
const NATIONAL_POOL = [
  "Swadhin pet-pujo — order like you mean it.",
  "Desh ka tyohaar, pet ka uphaar.",
  "Tricolour in the sky, tadka in the thali.",
];

const DEFAULT_QUOTES = [
  "Khali thali? The wok is already hot.",
  "An empty cart is a story waiting for its bite.",
  "Hungry? That is the easy part.",
  "Your thali is a blank page. Fill it deliciously.",
  "Good food takes minutes. Great decisions take seconds.",
  "Khali cart, bhora mon — cholbe na.",
  "Scroll kom, order beshi.",
  "Pet khali, mon kharap — fix it.",
  "Khide lagle lojja kiser?",
];

// ── Per-year tables. Puja = exact days + range ends; anything inside the
// range without a named day is Devi Paksha countdown (rotating pool). ──
type PujaYear = {
  mahalaya: string; // MM-DD
  bijoya: string; // MM-DD
  days: Record<string, DayInfo>; // MM-DD -> named day (Panchami..Dashami)
};

const PUJA_YEARS: Record<string, PujaYear> = {
  "2026": {
    mahalaya: "10-10",
    bijoya: "10-21",
    days: {
      "10-15": { day: "Maha Panchami", quote: Q.panchami },
      "10-16": { day: "Maha Shashthi", quote: Q.shashthi },
      "10-17": { day: "Maha Saptami", quote: Q.saptami },
      "10-18": { day: "Maha Ashtami", quote: Q.ashtami },
      "10-19": { day: "Maha Nabami", quote: Q.nabami },
      "10-20": { day: "Vijaya Dashami", quote: Q.dashami },
      "10-22": { day: "Bijoya", quote: Q.bijoya },
    },
  },
  "2027": {
    mahalaya: "09-29",
    bijoya: "10-11",
    days: {
      "10-04": { day: "Maha Panchami", quote: Q.panchami },
      "10-05": { day: "Maha Shashthi", quote: Q.shashthi },
      "10-06": { day: "Maha Saptami", quote: Q.saptami },
      "10-07": { day: "Maha Ashtami", quote: Q.ashtami },
      "10-08": { day: "Maha Ashtami · Sandhi Puja", quote: Q.ashtamiSandhi },
      "10-09": { day: "Maha Nabami", quote: Q.nabami },
      "10-10": { day: "Vijaya Dashami", quote: Q.dashami },
    },
  },
  "2028": {
    mahalaya: "09-18",
    bijoya: "09-29",
    days: {
      "09-23": { day: "Maha Panchami", quote: Q.panchami },
      "09-24": { day: "Maha Shashthi", quote: Q.shashthi },
      "09-25": { day: "Maha Saptami", quote: Q.saptami },
      "09-26": { day: "Maha Ashtami", quote: Q.ashtami },
      "09-27": { day: "Maha Nabami", quote: Q.nabami },
      "09-28": { day: "Vijaya Dashami", quote: Q.dashami },
    },
  },
  "2029": {
    mahalaya: "10-07",
    bijoya: "10-17",
    days: {
      "10-12": { day: "Maha Panchami", quote: Q.panchami },
      "10-13": { day: "Maha Shashthi", quote: Q.shashthi },
      "10-14": { day: "Maha Ashtami", quote: Q.ashtami },
      "10-15": { day: "Maha Nabami", quote: Q.nabami },
      "10-16": { day: "Vijaya Dashami", quote: Q.dashami },
    },
  },
  "2030": {
    mahalaya: "09-27",
    bijoya: "10-07",
    days: {
      "10-01": { day: "Maha Panchami", quote: Q.panchami },
      "10-02": { day: "Maha Shashthi", quote: Q.shashthi },
      "10-03": { day: "Maha Saptami", quote: Q.saptami },
      "10-04": { day: "Maha Ashtami", quote: Q.ashtami },
      "10-05": { day: "Maha Nabami", quote: Q.nabami },
      "10-06": { day: "Vijaya Dashami", quote: Q.dashami },
    },
  },
};

type SimpleTable = { days: Record<string, DayInfo> };

const DIWALI_YEARS: Record<string, SimpleTable> = {
  "2026": {
    days: {
      "11-06": { day: "Dhanteras", quote: Q.dhanteras },
      "11-07": { day: "Chhoti Diwali", quote: Q.chhoti },
      "11-08": { day: "Kali Puja · Deepavali", quote: Q.kali },
      "11-09": { day: "Deepavali", quote: Q.diwaliDay },
      "11-10": { day: "Bhai Dooj", quote: Q.bhaiDooj },
    },
  },
  "2027": {
    days: {
      "10-27": { day: "Dhanteras", quote: Q.dhanteras },
      "10-28": { day: "Chhoti Diwali", quote: Q.chhoti },
      "10-29": { day: "Kali Puja · Deepavali", quote: Q.kali },
      "10-30": { day: "Deepavali", quote: Q.diwaliDay },
      "10-31": { day: "Bhai Dooj", quote: Q.bhaiDooj },
    },
  },
  "2028": {
    days: {
      "10-15": { day: "Dhanteras", quote: Q.dhanteras },
      "10-16": { day: "Chhoti Diwali", quote: Q.chhoti },
      "10-17": { day: "Kali Puja · Deepavali", quote: Q.kali },
      "10-18": { day: "Deepavali", quote: Q.diwaliDay },
      "10-19": { day: "Bhai Dooj", quote: Q.bhaiDooj },
    },
  },
  "2029": {
    days: {
      "11-03": { day: "Dhanteras", quote: Q.dhanteras },
      "11-04": { day: "Chhoti Diwali", quote: Q.chhoti },
      "11-05": { day: "Kali Puja · Deepavali", quote: Q.kali },
      "11-06": { day: "Deepavali", quote: Q.diwaliDay },
      "11-07": { day: "Bhai Dooj", quote: Q.bhaiDooj },
    },
  },
  "2030": {
    days: {
      "10-24": { day: "Dhanteras", quote: Q.dhanteras },
      "10-25": { day: "Chhoti Diwali", quote: Q.chhoti },
      "10-26": { day: "Kali Puja · Deepavali", quote: Q.kali },
      "10-27": { day: "Deepavali", quote: Q.diwaliDay },
      "10-28": { day: "Bhai Dooj", quote: Q.bhaiDooj },
    },
  },
};

const HOLI_YEARS: Record<string, SimpleTable> = {
  "2026": {
    days: {
      "03-03": { day: "Holika Dahan", quote: Q.dahan },
      "03-04": { day: "Dol Purnima", quote: Q.dol },
    },
  },
  "2027": {
    days: {
      "03-21": { day: "Holika Dahan", quote: Q.dahan },
      "03-22": { day: "Dol Purnima", quote: Q.dol },
    },
  },
  "2028": {
    days: {
      "03-10": { day: "Holika Dahan", quote: Q.dahan },
      "03-11": { day: "Dol Purnima", quote: Q.dol },
    },
  },
  "2029": {
    days: {
      "02-28": { day: "Holika Dahan", quote: Q.dahan },
      "03-01": { day: "Dol Purnima", quote: Q.dol },
    },
  },
  "2030": {
    days: {
      "03-19": { day: "Holika Dahan", quote: Q.dahan },
      "03-20": { day: "Dol Purnima", quote: Q.dol },
    },
  },
};

const POHELA: Record<string, DayInfo> = {
  "04-14": { day: "Pohela Boishakh", quote: Q.noboborsho },
  "04-15": { day: "Noboborsho", quote: Q.noboborshoWeek },
  "04-16": { day: "Noboborsho", quote: Q.noboborshoWeek },
};

// Saraswati Puja (Vasant Panchami) — verified per year:
// 2026 Jan 23; 2027 Feb 11; 2028 Jan 31; 2029 Jan 19; 2030 Feb 7.
const SARASWATI_YEARS: Record<string, string> = {
  "2026": "01-23",
  "2027": "02-11",
  "2028": "01-31",
  "2029": "01-19",
  "2030": "02-07",
};

/** YYYY-MM-DD + MM-DD + day-of-year + IST hour in Asia/Kolkata. */
export function kolkataParts(now: Date): {
  key: string;
  year: string;
  mmdd: string;
  dayOfYear: number;
  hour: number;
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
  let hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hour12: false,
    }).format(now)
  );
  if (hour === 24) hour = 0; // midnight quirk in some implementations
  return {
    key,
    year,
    mmdd,
    dayOfYear: Math.round((day - start) / 86400000),
    hour,
  };
}

export function daypartOf(hour: number): FestivalState["daypart"] {
  if (hour >= 5 && hour < 11) return "Morning";
  if (hour >= 11 && hour < 15) return "Noon";
  if (hour >= 15 && hour < 18) return "Afternoon";
  if (hour >= 18 && hour < 22) return "Evening";
  return "Night";
}

type InnerState = Omit<FestivalState, "bucket" | "daypart">;

function getFestivalStateInner(now: Date): InnerState {
  const { year, mmdd } = kolkataParts(now);
  // 10-minute rotation bucket — quotes change ~every 10 mins as the
  // cached state revalidates.
  const bucket = Math.floor(now.getTime() / 600000);
  const spin = <T,>(pool: T[]): T => pool[bucket % pool.length];
  const fallback: InnerState = {
    id: null,
    greeting: null,
    dayName: null,
    quote: spin(DEFAULT_QUOTES),
    pool: DEFAULT_QUOTES,
    fx: "none",
  };

  // Fixed Gregorian festivals (every year).
  if (mmdd >= "12-24" && mmdd <= "12-26")
    return {
      id: "christmas",
      greeting: "Merry Christmas",
      dayName: mmdd === "12-25" ? "Christmas Day" : "Christmas week",
      quote: spin(XMAS_POOL),
      pool: XMAS_POOL,
      fx: "snow",
    };
  if (mmdd >= "12-31" || mmdd <= "01-02")
    return {
      id: "newyear",
      greeting: "Happy New Year",
      dayName: mmdd === "01-01" ? "New Year's Day" : "New Year week",
      quote: spin(NEWYEAR_POOL),
      pool: NEWYEAR_POOL,
      fx: "sparks",
    };
  const pohela = POHELA[mmdd];
  if (pohela)
    return {
      id: "pohela",
      greeting: "Shubho Noboborsho",
      dayName: pohela.day,
      quote: pohela.day === "Pohela Boishakh" ? Q.noboborsho : spin(POhela_POOL),
      pool: POhela_POOL,
      fx: "glow",
    };

  // Saraswati Puja (single day, per-year table).
  if (SARASWATI_YEARS[year] === mmdd)
    return {
      id: "saraswati",
      greeting: "Shubho Saraswati Puja",
      dayName: "Vasant Panchami",
      quote: spin(SARASWATI_POOL),
      pool: SARASWATI_POOL,
      fx: "glow",
    };

  // National days (fixed Gregorian dates, every year).
  if (mmdd === "08-15")
    return {
      id: "national",
      greeting: "Happy Independence Day",
      dayName: "15 August",
      quote: spin(NATIONAL_POOL),
      pool: NATIONAL_POOL,
      fx: "sparks",
    };
  if (mmdd === "01-26")
    return {
      id: "national",
      greeting: "Happy Republic Day",
      dayName: "26 January",
      quote: spin(NATIONAL_POOL),
      pool: NATIONAL_POOL,
      fx: "sparks",
    };

  // Lunar tables (per-year).
  const puja = PUJA_YEARS[year];
  if (puja) {
    if (mmdd === puja.mahalaya)
      return {
        id: "puja",
        greeting: "Shubho Mahalaya",
        dayName: "Mahalaya",
        quote: Q.mahalaya,
        pool: [Q.mahalaya],
        fx: "petals",
      };
    if (mmdd === puja.bijoya)
      return {
        id: "puja",
        greeting: "Shubho Bijoya",
        dayName: "Bijoya",
        quote: Q.bijoya,
        pool: [Q.bijoya],
        fx: "petals",
      };
    const named = puja.days[mmdd];
    if (named)
      return {
        id: "puja",
        greeting: named.day === "Bijoya" ? "Shubho Bijoya" : "Shubho Sharadiya",
        dayName: named.day,
        quote: spin([named.quote, ...PUJA_POOL]),
        pool: [named.quote, ...PUJA_POOL],
        fx: "petals",
      };
    if (mmdd >= puja.mahalaya && mmdd <= puja.bijoya)
      return {
        id: "puja",
        greeting: "Shubho Sharadiya",
        dayName: "Devi Paksha",
        quote: spin(MAA_ASCHE_POOL),
        pool: MAA_ASCHE_POOL,
        fx: "petals",
      };
  }
  const diwali = DIWALI_YEARS[year]?.days[mmdd];
  if (diwali)
    return {
      id: "diwali",
      greeting: "Shubho Deepavali",
      dayName: diwali.day,
      quote: diwali.day === "Deepavali" || diwali.day.startsWith("Kali") ? diwali.quote : spin(DIWALI_POOL),
      pool: [diwali.quote, ...DIWALI_POOL],
      fx: "sparks",
    };
  const holi = HOLI_YEARS[year]?.days[mmdd];
  if (holi)
    return {
      id: "holi",
      greeting: "Shubho Dol",
      dayName: holi.day,
      quote: holi.day === "Dol Purnima" ? Q.dol : spin(HOLI_POOL),
      pool: [holi.quote, ...HOLI_POOL],
      fx: "gulal",
    };
  return fallback;
}

// Public entry: inner state + wall-clock bucket + IST daypart, so every
// visitor (and every render) agrees on time without client clock reads.
export function getFestivalState(now: Date): FestivalState {
  const { hour } = kolkataParts(now);
  return {
    ...getFestivalStateInner(now),
    bucket: Math.floor(now.getTime() / 300000),
    daypart: daypartOf(hour),
  };
}
