// Grades an "explain in your own words" answer against the key ideas of a question. Rules only: no AI, nothing sent.
const NEGATORS = new Set(["not", "no", "never", "nothing", "none", "without"]);
const IRREGULAR = { froze: "freez", frozen: "freez", took: "tak", taken: "tak", went: "go", gone: "gone", made: "mak", gave: "giv", given: "giv", ran: "run", got: "get" };
const GAP = 2; // words allowed between the words of a phrase
const BEFORE = 3; // a negator this close before a phrase turns it around

function stem(word) {
  if (IRREGULAR[word]) return IRREGULAR[word];
  let w = word;
  if (w.length > 3 && w.endsWith("ies")) w = w.slice(0, -3) + "y";
  else if (w.length > 3 && /(ss|x|ch|sh|o)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  const cut = w.length > 5 && w.endsWith("ing") ? 3 : w.length > 4 && w.endsWith("ed") ? 2 : 0;
  if (cut) w = w.slice(0, -cut).replace(/([bdgmnprt])\1$/, "$1");
  return w.length > 3 && w.endsWith("e") && !w.endsWith("ee") ? w.slice(0, -1) : w;
}

/** Clauses of stemmed words. A negator does not reach across punctuation, "but" or "because". */
export function clauses(text) {
  return String(text).toLowerCase()
    .replace(/[’‘]/g, "'").replace(/\bcan't\b|\bcannot\b/g, "can not").replace(/\bwon't\b/g, "will not").replace(/n't\b/g, " not")
    .split(/[.,;:!?。、！？\n]+|\b(?:but|because|so|when|if|although|while)\b/)
    .map(c => (c.match(/[a-z0-9]+/g) ?? []).filter(w => !["a", "an", "the"].includes(w)).map(stem))
    .filter(c => c.length);
}

/** "yes" if the phrase is said, "negated" if only its opposite is ("does not get bigger"), otherwise "no" */
function find(said, phrase) {
  const words = clauses(phrase).flat();
  let found = "no";
  for (const clause of said) {
    for (let start = 0; start < clause.length; start++) {
      if (clause[start] !== words[0]) continue;
      let at = start, k = 1;
      for (; k < words.length; k++) {
        const next = clause.slice(at + 1, at + 2 + GAP).indexOf(words[k]);
        if (next < 0) break;
        at += 1 + next;
      }
      if (k < words.length) continue;
      const around = clause.slice(Math.max(0, start - BEFORE), at + 1);
      if (!around.some(w => NEGATORS.has(w) && !words.includes(w))) return "yes";
      found = "negated";
    }
  }
  return found;
}

/**
 * @param {string} answer
 * @param {{ideas: string[][], no?: string[]}} item each idea is a list of ways to say it; "no" lists wrong claims
 * @returns {{level: "good"|"close"|"retry", missing: number[]}} missing: indexes of the ideas not said
 */
export function grade(answer, item) {
  const said = clauses(answer);
  const ideas = item.ideas.map(phrases => {
    const results = phrases.map(p => find(said, p));
    return results.includes("yes") ? "yes" : results.includes("negated") ? "negated" : "no";
  });
  const missing = ideas.flatMap((r, i) => r === "yes" ? [] : [i]);
  const opposite = ideas.includes("negated") || (item.no ?? []).some(p => find(said, p) === "yes");
  return { level: opposite || missing.length === ideas.length ? "retry" : missing.length ? "close" : "good", missing };
}
