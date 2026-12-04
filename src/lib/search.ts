/**
 * Forgiving text matching for the shop search. People type titles the way
 * they say them: "peer e kamil", "PEER-E-KAMIL", "peerekamil", "kamil peer",
 * "pir kamil", "nimra ahmed" (Nemrah), "umaira" (Umera), "kite runer". All of
 * those should find the book.
 *
 * - Case, accents, hyphens and punctuation are ignored ("Héctor" = "hector").
 * - Every word typed must match, in any order.
 * - A word matches when it starts a word of the book ("kam" → "Kamil"), when it
 *   matches with the spaces removed ("peerekamil"), when it differs by a typo
 *   or two, or when only its vowels differ — Roman Urdu has no fixed spelling,
 *   so "pir"/"peer" and "nimra"/"nemrah" are the same word.
 * - Urdu script works too: letters of any language are kept.
 */

/** Lower case, accents folded, anything but letters and digits → space. */
export function normalizeText(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * A word's consonant skeleton for Roman Urdu spelling variants: vowels, h, w,
 * y dropped and doubled letters merged. "peer"/"pir" → "pr",
 * "nemrah"/"nimra" → "nmr", "umera"/"umaira" → "mr".
 */
function skeleton(word: string) {
  return word.replace(/[aeiouhwy]/g, "").replace(/(.)\1+/g, "$1");
}

/** Edit distance, stopping early once it passes `max`. */
function withinDistance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      best = Math.min(best, row[j]);
    }
    if (best > max) return false;
    prev = row;
  }
  return prev[b.length] <= max;
}

/** How closely one typed word matches one word of the book (0 = no match). */
function wordScore(token: string, word: string) {
  if (word === token) return 4;
  if (word.startsWith(token)) return 3;
  const typos = token.length >= 7 ? 2 : token.length >= 4 ? 1 : 0;
  if (typos && withinDistance(token, word, typos)) return 2;
  const sk = skeleton(token);
  if (sk.length >= 2 && token.length >= 3 && sk === skeleton(word)) return 2;
  return 0;
}

export type SearchField = { text: string; weight: number };

export type MatchResult = {
  /** 0 means no match. */
  score: number;
  /** Every word matched exactly or as a prefix (no typo or spelling guess). */
  strict: boolean;
};

const NO_MATCH: MatchResult = { score: 0, strict: false };

/**
 * Scores a record against a query. `fields` are the record's searchable
 * texts with their importance (e.g. title 3, author 2, category 1).
 */
export function scoreMatch(query: string, fields: SearchField[]): MatchResult {
  const q = normalizeText(query);
  if (!q) return NO_MATCH;
  const qCompact = q.replace(/ /g, "");
  const tokens = q.split(" ");
  const prepared = fields.map((f) => {
    const text = normalizeText(f.text);
    return { ...f, text, words: text.split(" "), compact: text.replace(/ /g, "") };
  });

  // Whole phrase, with or without spaces: "peer e kamil", "peerekamil".
  let phrase = 0;
  for (const field of prepared) {
    if (!field.text) continue;
    if (field.text === q || field.compact === qCompact) {
      phrase = Math.max(phrase, 20 * field.weight);
    } else if (
      field.text.startsWith(q) ||
      (qCompact.length >= 4 && field.compact.includes(qCompact))
    ) {
      phrase = Math.max(phrase, 10 * field.weight);
    }
  }

  // Otherwise every typed word must match somewhere, in any order.
  let words = 0;
  let strict = true;
  for (const token of tokens) {
    let best = 0;
    let bestStrict = false;
    for (const field of prepared) {
      for (const word of field.words) {
        const score = wordScore(token, word);
        best = Math.max(best, score * field.weight);
        if (score >= 3) bestStrict = true;
      }
      if (token.length >= 4 && field.compact.includes(token)) {
        best = Math.max(best, 2 * field.weight);
        bestStrict = true;
      }
    }
    if (!best) {
      return phrase ? { score: phrase, strict: true } : NO_MATCH;
    }
    words += best;
    strict &&= bestStrict;
  }
  return { score: phrase + words, strict: strict || phrase > 0 };
}
