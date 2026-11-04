import type { MenuItem } from "@/lib/dishes";

// Smart, Zomato-style menu search.
//
// Three layers:
//   1. Direct   — the words actually appear in the dish name, category,
//                 tags or description (with veg handled sensibly so "veg"
//                 never matches "Non-Veg").
//   2. Related  — the words belong to a known food concept ("burger" →
//                 sandwich, "noodles" → maggie, "healthy" → bowls) so we
//                 can show the closest dishes instead of nothing.
//   3. Fuzzy    — small typos ("sandwitch", "chiken") still land on the
//                 right dish, like a search box should.
//
// Pure functions, no React imports — safe on server and client.

export type SearchIntent = { term: string; label: string };

export type SearchResult = {
  /** Dishes that matched every query word. */
  direct: MenuItem[];
  /** What to display: direct matches, or the closest dishes when none. */
  shown: MenuItem[];
  /** True when `shown` are real matches (not a best-guess fallback). */
  hasDirect: boolean;
  /** Closest food concept when nothing matched exactly. */
  intent: SearchIntent | null;
  /** A corrected word for an obvious typo, e.g. "sandwich". */
  correction: string | null;
};

type Group = { label: string; terms: string[] };

const GROUPS: Group[] = [
  {
    label: "sandwich",
    terms: [
      "sandwich",
      "sandwitch",
      "sandwhich",
      "grilled",
      "toast",
      "toastie",
      "sub",
      "burger",
      "burgers",
    ],
  },
  {
    label: "maggie",
    terms: [
      "maggie",
      "maggi",
      "maggy",
      "noodle",
      "noodles",
      "chowmein",
      "chow",
      "mein",
      "hakka",
      "ramen",
      "instant",
    ],
  },
  {
    label: "pasta",
    terms: ["pasta", "penne", "macaroni", "spaghetti", "italian", "pizza"],
  },
  {
    label: "bowl",
    terms: ["bowl", "bowls", "healthy", "protein", "salad", "diet", "gym", "rice"],
  },
  {
    label: "korean",
    terms: ["korean", "gochujang", "chilli", "chili", "garlic", "spicy"],
  },
  {
    label: "egg",
    terms: ["egg", "eggs", "omelette", "omelet", "boiled", "anda", "yolk"],
  },
  { label: "chicken", terms: ["chicken", "murgh"] },
  { label: "paneer", terms: ["paneer", "cottage"] },
  { label: "soya", terms: ["soya", "soy"] },
  {
    label: "creamy",
    terms: ["cream", "creamy", "cheese", "cheesy", "alfredo"],
  },
];

// Filler words people type but that carry no menu meaning.
const STOP = new Set([
  "a",
  "an",
  "the",
  "some",
  "any",
  "i",
  "im",
  "want",
  "wanna",
  "would",
  "like",
  "please",
  "pls",
  "give",
  "me",
  "to",
  "eat",
  "order",
  "food",
  "dish",
  "dishes",
  "something",
  "anything",
  "for",
  "of",
  "with",
  "and",
  "or",
  "cheap",
  "budget",
  "best",
  "top",
  "good",
  "tasty",
  "delicious",
  "fresh",
  "available",
  "today",
  "now",
  "my",
  "your",
  "is",
  "it",
  "do",
  "you",
  "have",
  "has",
  "can",
  "could",
  "non",
]);

// "veg" is special: it must never substring-match "Non-Veg".
const VEG_WORDS = new Set(["veg", "veggie", "veggies", "vegetarian", "vegan"]);
// "non veg" / "non-veg" / "nonveg" all mean the opposite.
const NONVEG_WORD = "nonveg";

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Levenshtein distance with an early exit once `max` is exceeded. */
function lev(a: string, b: string, max: number): number {
  const al = a.length;
  const bl = b.length;
  if (Math.abs(al - bl) > max) return max + 1;
  let prev: number[] = new Array(bl + 1);
  let cur: number[] = new Array(bl + 1);
  for (let j = 0; j <= bl; j++) prev[j] = j;
  for (let i = 1; i <= al; i++) {
    cur[0] = i;
    let rowMin = i;
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    const swap = prev;
    prev = cur;
    cur = swap;
  }
  return prev[bl];
}

/** Find the food concept a word belongs to: exact, prefix, then typo. */
function groupFor(
  tok: string
): { group: Group; matched: string } | null {
  for (const group of GROUPS) {
    for (const term of group.terms) {
      if (term === tok) return { group, matched: term };
    }
  }
  if (tok.length >= 3) {
    for (const group of GROUPS) {
      for (const term of group.terms) {
        if (term.length > tok.length && term.startsWith(tok)) {
          return { group, matched: term };
        }
      }
    }
  }
  if (tok.length >= 4) {
    const max = tok.length >= 7 ? 2 : 1;
    for (const group of GROUPS) {
      for (const term of group.terms) {
        if (term.length < 3) continue;
        if (Math.abs(term.length - tok.length) > max) continue;
        if (lev(tok, term, max) <= max) return { group, matched: term };
      }
    }
  }
  return null;
}

type Ranked = {
  item: MenuItem;
  direct: number;
  related: number;
  coverage: number;
};

function rankItem(it: MenuItem, toks: string[]): Ranked {
  const name = norm(it.name);
  const desc = norm(it.description ?? "");
  const cat = norm(`${it.categories?.name ?? ""} ${it.categories?.slug ?? ""}`);
  const tags = norm((it.tags ?? []).join(" "));
  const nameWords = name.split(" ").filter(Boolean);

  let direct = 0;
  let related = 0;
  let coverage = 0;

  for (const tok of toks) {
    let hit = 0;
    if (VEG_WORDS.has(tok)) {
      // Only genuine vegetarian dishes match "veg".
      if (it.is_veg) hit = 34;
    } else if (tok === NONVEG_WORD) {
      if (!it.is_veg) hit = 34;
    } else if (nameWords.some((w) => w.startsWith(tok))) {
      hit = 30;
    } else if (name.includes(tok)) {
      hit = 22;
    } else if (cat.includes(tok)) {
      hit = 16;
    } else if (tags.includes(tok)) {
      hit = 12;
    } else if (desc.includes(tok)) {
      hit = 8;
    }

    if (hit) {
      direct += hit;
      coverage += 1;
      continue;
    }

    // No direct hit — look for a related concept or a near-miss spelling.
    if (VEG_WORDS.has(tok) || tok === NONVEG_WORD) continue;

    let relatedHit = 0;
    const g = groupFor(tok);
    if (g) {
      for (const term of g.group.terms) {
        if (term.length < 3) continue;
        if (name.includes(term)) {
          relatedHit = 12;
          break;
        }
        if (cat.includes(term)) {
          relatedHit = 10;
          break;
        }
        if (tags.includes(term)) {
          relatedHit = 8;
          break;
        }
        if (desc.includes(term)) {
          relatedHit = 6;
          break;
        }
      }
    } else if (tok.length >= 4) {
      const max = tok.length >= 7 ? 2 : 1;
      const typo = nameWords.some(
        (w) =>
          w.length >= 4 &&
          Math.abs(w.length - tok.length) <= max &&
          lev(tok, w, max) <= max
      );
      if (typo) relatedHit = 10;
    }
    related += relatedHit;
  }

  return { item: it, direct, related, coverage };
}

export function searchMenu(pool: MenuItem[], rawQuery: string): SearchResult {
  const toks = norm(rawQuery)
    .replace(/\bnon\s+veg\b/g, NONVEG_WORD)
    .split(" ")
    .filter((t) => t && !STOP.has(t) && !/^\d+$/.test(t));

  // Blank (or only filler) query — nothing filtered.
  if (!toks.length) {
    return {
      direct: pool,
      shown: pool,
      hasDirect: true,
      intent: null,
      correction: null,
    };
  }

  const ranked = pool.map((it) => rankItem(it, toks));
  const full = ranked.filter((r) => r.coverage === toks.length);

  if (full.length) {
    full.sort((a, b) => b.direct + b.related - (a.direct + a.related));
    const ordered = full.map((r) => r.item);
    return {
      direct: ordered,
      shown: ordered,
      hasDirect: true,
      intent: null,
      correction: null,
    };
  }

  // Nothing matched every word — guess the closest concept and correction.
  let intent: SearchIntent | null = null;
  let correction: string | null = null;
  for (const tok of toks) {
    const g = groupFor(tok);
    if (g) {
      intent = { term: tok, label: g.group.label };
      if (g.matched !== tok) correction = g.matched;
      break;
    }
  }

  const related = ranked
    .filter((r) => r.related > 0 || r.coverage > 0)
    .sort(
      (a, b) =>
        b.direct * 10 + b.related - (a.direct * 10 + a.related)
    );

  return {
    direct: [],
    shown: related.map((r) => r.item),
    hasDirect: false,
    intent,
    correction,
  };
}

/** Popular picks for the "nothing matched" state. */
export function popularPicks(pool: MenuItem[], limit = 6): MenuItem[] {
  const best = pool.filter((i) => i.is_bestseller);
  return (best.length ? best : pool).slice(0, limit);
}
