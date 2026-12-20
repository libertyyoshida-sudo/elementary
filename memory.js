// Memory state per item, recalculated from the answer log (FSRS). Pure functions: same log, same result.
import { createEmptyCard, fsrs, Rating } from "./vendor/fsrs.js";

export const TARGET = 0.9; // review when the chance of remembering drops below this
export const GEN_PASS = 0.8; // math: share of correct answers in a day that counts as "remembered"

const scheduler = fsrs({ request_retention: TARGET, enable_fuzz: false, enable_short_term: false });

/** Calendar day in Japan (UTC+9, no daylight saving), e.g. "2026-12-20" */
export const jstDay = time => new Date(new Date(time).getTime() + 9 * 3600_000).toISOString().slice(0, 10);

/**
 * One rating per item per Japanese day. A fixed question counts its first answer of the day;
 * a math generator ("gen:" key) passes when at least GEN_PASS of the day's answers were right.
 * @param {{item_key: string, unit_id: string, correct: boolean, answered_at: string}[]} rows in any order
 */
export function dailyRatings(rows) {
  const days = new Map();
  for (const r of [...rows].sort((a, b) => Date.parse(a.answered_at) - Date.parse(b.answered_at))) {
    const key = `${r.item_key} ${jstDay(r.answered_at)}`;
    if (!days.has(key)) days.set(key, []);
    days.get(key).push(r);
  }
  return [...days.values()].map(day => ({
    item_key: day[0].item_key,
    unit_id: day[0].unit_id,
    time: day[0].answered_at,
    remembered: day[0].item_key.startsWith("gen:") ? day.filter(r => r.correct).length / day.length >= GEN_PASS : day[0].correct,
  }));
}

/** @returns {Map<string, {unit_id: string, card: import("ts-fsrs").Card}>} by item_key */
export function replay(rows) {
  const items = new Map();
  for (const { item_key, unit_id, time, remembered } of dailyRatings(rows)) {
    const at = new Date(time);
    const card = items.get(item_key)?.card ?? createEmptyCard(at);
    items.set(item_key, { unit_id, card: scheduler.next(card, at, remembered ? Rating.Good : Rating.Again).card });
  }
  return items;
}

/** Chance (0-1) of remembering the item at the given time */
export const retrievability = (item, when) => scheduler.get_retrievability(item.card, new Date(when), false);

/** Items below the target now, weakest first. An item already answered today is never listed. */
export function dueItems(items, now, limit = 10) {
  const today = jstDay(now);
  return [...items]
    .filter(([, item]) => jstDay(item.card.last_review) !== today)
    .map(([item_key, item]) => ({ item_key, unit_id: item.unit_id, r: retrievability(item, now) }))
    .filter(x => x.r < TARGET)
    .sort((a, b) => a.r - b.r || a.item_key.localeCompare(b.item_key))
    .slice(0, limit);
}
