/**
 * Instant fuzzy Indonesian product search. Pure + isomorphic: the Cmd+K modal runs it client-side
 * over the published index, /api/search runs the same function on the server.
 */
import type { SearchEntry } from "./view";

/** Everyday Indonesian words → catalog vocabulary. */
const SYNONYMS: Record<string, string[]> = {
  botol: ["flask", "tumbler", "botol"],
  tumbler: ["flask", "botol"],
  termos: ["flask"],
  bantal: ["pillow", "bantal", "guling"],
  sprei: ["bedsheet", "sprei", "seprai"],
  seprai: ["bedsheet", "sprei"],
  selimut: ["blanket", "selimut"],
  kasur: ["memory foam", "kasur", "matras"],
  jam: ["watch", "band", "jam"],
  arloji: ["watch", "jam"],
  sepatu: ["sepatu", "sneakers", "hyperblast", "gazelle", "ventela"],
  sneaker: ["sneakers", "sepatu"],
  kaos: ["tee", "crew neck", "kaos", "tshirt"],
  baju: ["tee", "kaos", "hoodie"],
  jaket: ["hoodie", "jaket"],
  celana: ["jeans", "jogger", "celana"],
  kacamata: ["wayfarer", "kacamata", "sunglasses"],
  headset: ["headphone", "earbuds", "tws", "anc"],
  headphone: ["headphone", "wh-1000xm5"],
  earphone: ["earbuds", "tws", "earphone"],
  tws: ["tws", "earbuds"],
  keyboard: ["keyboard", "keychron", "maxfit"],
  mouse: ["mouse", "mx master", "superlight"],
  tas: ["workpack", "tas", "ransel", "backpack"],
  ransel: ["workpack", "backpack"],
  lampu: ["lamp", "lampu"],
  wangi: ["mist", "diffuser", "aroma"],
  parfum: ["mist", "wangi", "aroma"],
  vitamin: ["vitamin", "ester c", "magnesium"],
  suplemen: ["suplemen", "whey", "magnesium"],
  protein: ["whey", "protein"],
  tidur: ["sleeping", "tidur"],
  gadget: ["electronics & gadgets"],
  elektronik: ["electronics & gadgets"],
  olahraga: ["wellness", "olahraga", "gym"],
  murah: ["murah"],
};

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9&\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Bounded Levenshtein (returns limit+1 when exceeded). */
export function editDistance(a: string, b: string, limit = 2): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min((prev[j] ?? 0) + 1, (cur[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > limit) return limit + 1;
    prev = cur;
  }
  return prev[b.length] ?? limit + 1;
}

function tokenScore(token: string, haystackWords: string[], haystack: string): number {
  if (haystack.includes(token)) return token.length >= 3 ? 3 : 1.5;
  let best = 0;
  const limit = token.length >= 7 ? 2 : token.length >= 4 ? 1 : 0;
  if (limit === 0) return 0;
  for (const w of haystackWords) {
    if (w.startsWith(token.slice(0, Math.max(3, token.length - 1)))) best = Math.max(best, 2);
    else if (editDistance(token, w.slice(0, token.length + limit), limit) <= limit) best = Math.max(best, 1.5);
  }
  return best;
}

export interface SearchHit {
  entry: SearchEntry;
  score: number;
}

export function searchCatalog(index: readonly SearchEntry[], query: string, limit = 8): SearchHit[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const tokens = q.split(" ").filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  const hits: SearchHit[] = [];
  for (const entry of index) {
    const name = normalize(`${entry.brand} ${entry.name}`);
    const meta = normalize(`${entry.categoryName} ${entry.tags.join(" ")} ${entry.origin}`);
    const all = `${name} ${meta}`;
    const words = all.split(" ");
    let score = 0;
    let matched = 0;
    for (const t of tokens) {
      const expansions = [t, ...(SYNONYMS[t] ?? []).map(normalize)];
      const s = Math.max(...expansions.map((e) => (e.includes(" ") ? (all.includes(e) ? 3 : 0) : tokenScore(e, words, all))));
      if (s > 0) {
        matched++;
        score += s + (name.includes(t) ? 1.5 : 0);
      }
    }
    if (matched === tokens.length) hits.push({ entry, score: score + (name.startsWith(q) ? 3 : 0) });
  }
  return hits.sort((a, b) => b.score - a.score || a.entry.priceIdr - b.entry.priceIdr).slice(0, limit);
}
