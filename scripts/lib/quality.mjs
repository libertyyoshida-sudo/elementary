// Content quality rules for a unit. Used by npm run check (draft and checked units) and npm run quality (every unit).
export const MIN_QUESTIONS = 20, MIN_WORDS = 8;
const MAX = { question: 200, option: 80, explanation: 250, word: 40 };

const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;
/** Japanese is allowed in a gloss in brackets, e.g. "pistil (めしべ)" */
const outsideBrackets = s => s.replace(/[（(][^）)]*[）)]/g, "");
// Case, spacing, quotes and a final stop do not make a different question. Signs do: "-2" is not "2" and "3 - 5" is not "3 + 5".
export const norm = s => String(s).toLowerCase().replace(/["'“”‘’]/g, "").replace(/\s+/g, " ").replace(/[\s.?!。]+$/u, "").trim();
const short = s => (s.length > 40 ? s.slice(0, 40) + "…" : s);

/** @returns {string[]} what is wrong with the unit itself; checked units must also meet the size minimums */
export function qualityIssues(u) {
  const out = [];
  const japanese = u.s === "japanese"; // Japanese-language units are about Japanese text
  const text = (where, s, max) => {
    if (s !== s.trim() || /\s{2}/.test(s)) out.push(`${where}: extra spaces: "${short(s)}"`);
    if (max && s.length > max) out.push(`${where}: ${s.length} characters (at most ${max}): "${short(s)}"`);
    if (!japanese && JAPANESE.test(outsideBrackets(s))) out.push(`${where}: Japanese outside brackets: "${short(s)}"`);
  };

  const seen = new Map();
  (u.qs ?? []).forEach(([q, a, wrong, x], i) => {
    const at = `Q${i + 1}`;
    text(`${at} question`, q, MAX.question);
    text(`${at} answer`, a, MAX.option);
    wrong.forEach(w => text(`${at} wrong answer`, w, MAX.option));
    text(`${at} explanation`, x, MAX.explanation);
    const key = norm(q);
    if (seen.has(key)) out.push(`${at}: same question as Q${seen.get(key)}: "${short(q)}"`); else seen.set(key, i + 1);
    const options = [a, ...wrong].map(norm);
    if (new Set(options).size !== options.length) out.push(`${at}: two choices mean the same: "${short(q)}"`);
  });

  const english = new Set();
  for (const [en, ja] of u.words ?? []) {
    if (en !== en.trim() || /\s{2}/.test(en) || en.length > MAX.word) out.push(`word "${short(en)}": extra spaces or longer than ${MAX.word}`);
    if (!japanese && JAPANESE.test(outsideBrackets(en))) out.push(`word "${short(en)}": the English side has Japanese`);
    if (ja.length > MAX.word) out.push(`word "${short(en)}": the Japanese side is longer than ${MAX.word}`);
    if (english.has(norm(en))) out.push(`word "${short(en)}": listed twice`);
    english.add(norm(en));
  }

  if (u.status === "checked") {
    if (!u.gen && (u.qs?.length ?? 0) < MIN_QUESTIONS) out.push(`a checked unit needs ${MIN_QUESTIONS} or more questions (has ${u.qs?.length ?? 0})`);
    if (u.words.length < MIN_WORDS) out.push(`a checked unit needs ${MIN_WORDS} or more words (has ${u.words.length})`);
  }
  return out;
}

/** The same question wording in two units. @returns {{unit: string, other: string, message: string}[]} */
export function duplicatesAcross(units) {
  const first = new Map(), out = [];
  for (const u of units) for (const [q] of u.qs ?? []) {
    const key = norm(q), other = first.get(key);
    if (other && other !== u.id) out.push({ unit: u.id, other, message: `same question as in ${other}: "${short(q)}"` });
    else first.set(key, u.id);
  }
  return out;
}
