// XP, streak and badges, recalculated from the answer log. Pure functions: same log, same result.
import { jstDay, replay, retrievability, TARGET } from "./memory.js";

export const GOAL = 10; // answers in a day
export const XP = { correct: 10, review: 5, goal: 50, streak: 5 };
export const STREAK_CAP = 7, GEN_DAILY = 20;
export const COSTUME_XP = [500, 1500, 4000, 10000]; // Hoot gets one more item at each
export const MASTER_DAYS = 3, MASTER_ANSWERS = 5, MASTER_SHARE = 0.8;

const dayNumber = day => Date.parse(day) / 86400_000; // "2026-12-20" -> whole days since 1970
const week = n => Math.floor((n + 3) / 7); // weeks start on Monday

/**
 * A streak continues over missed days if each can use its own week's rest ticket (one per week).
 * @param {number[]} days goal days, ascending
 */
function streaks(days, today) {
  const used = new Set(), at = new Map();
  let count = 0, last = null;
  const bridge = (from, to) => {
    const weeks = [];
    for (let d = from + 1; d < to; d++) {
      const w = week(d);
      if (used.has(w) || weeks.includes(w)) return false;
      weeks.push(w);
    }
    weeks.forEach(w => used.add(w));
    return true;
  };
  for (const day of days) {
    if (last !== null && !bridge(last, day)) count = 0;
    at.set(day, ++count);
    last = day;
  }
  // today is not a missed day until it is over
  const current = last !== null && bridge(last, today) ? count : 0;
  return { at, current, restUsed: used.has(week(today)) };
}

/**
 * @param {{item_key: string, unit_id: string, correct: boolean, answered_at: string}[]} rows in any order
 * @param {{id: string, s: string}[]} units
 * @param {{xp: number, masters: string[]} | null} carry what was earned by rows no longer kept (see carryOver)
 */
export function progress(rows, units, now, carry = null) {
  const answered = new Map(), paid = new Set(), genPaid = new Map(), tallies = new Map(), masterDays = new Map();
  let xp = carry?.xp ?? 0;
  for (const r of [...rows].sort((a, b) => Date.parse(a.answered_at) - Date.parse(b.answered_at))) {
    const day = jstDay(r.answered_at), unitDay = `${r.unit_id} ${day}`;
    answered.set(day, (answered.get(day) ?? 0) + 1);

    if (r.correct) {
      if (r.item_key.startsWith("gen:")) {
        const n = genPaid.get(unitDay) ?? 0;
        if (n < GEN_DAILY) { genPaid.set(unitDay, n + 1); xp += XP.correct; }
      } else if (!paid.has(`${r.item_key} ${day}`)) { paid.add(`${r.item_key} ${day}`); xp += XP.correct; }
    }

    // a unit's day counts once it has been good at any point, so later mistakes never take a badge away
    const t = tallies.get(unitDay) ?? { n: 0, right: 0 };
    tallies.set(unitDay, t);
    t.n++; t.right += r.correct ? 1 : 0;
    if (t.n >= MASTER_ANSWERS && t.right / t.n >= MASTER_SHARE)
      masterDays.set(r.unit_id, (masterDays.get(r.unit_id) ?? new Set()).add(day));
  }

  replay(rows, (rating, prior) => {
    if (prior && retrievability(prior, rating.time) < TARGET) xp += XP.review;
  });

  const today = jstDay(now);
  const goalDays = [...answered].filter(([, n]) => n >= GOAL).map(([day]) => dayNumber(day)).sort((a, b) => a - b);
  const streak = streaks(goalDays, dayNumber(today));
  for (const n of streak.at.values()) xp += XP.goal + XP.streak * Math.min(n, STREAK_CAP);

  const masters = new Set(carry?.masters);
  for (const [unit, days] of masterDays) if (days.size >= MASTER_DAYS) masters.add(unit);

  /** @type {Record<string, "bronze"|"silver"|"gold">} */
  const subjects = {};
  for (const s of new Set(units.map(u => u.s))) {
    const all = units.filter(u => u.s === s), n = all.filter(u => masters.has(u.id)).length;
    if (n) subjects[s] = n === all.length ? "gold" : n >= 3 ? "silver" : "bronze";
  }

  const count = answered.get(today) ?? 0;
  return {
    xp,
    costume: COSTUME_XP.filter(at => xp >= at).length,
    nextCostumeAt: COSTUME_XP.find(at => xp < at) ?? null,
    streak: streak.current,
    restUsed: streak.restUsed,
    today: { answered: count, goal: GOAL, done: count >= GOAL },
    masters: [...masters].sort(),
    subjects,
  };
}

/** Call before old rows are dropped from a log, so that XP and badges do not go down */
export function carryOver(all, kept, previous = null) {
  const before = progress(all, [], 0), after = progress(kept, [], 0);
  return {
    xp: (previous?.xp ?? 0) + Math.max(0, before.xp - after.xp),
    masters: [...new Set([...(previous?.masters ?? []), ...before.masters])].sort(),
  };
}

/**
 * What was reached between two results of progress(). Nothing when there is no earlier one,
 * so a reload or a login never celebrates the same thing again.
 * @param {ReturnType<typeof progress> | null} before
 * @param {ReturnType<typeof progress> | null} after
 */
export function newAwards(before, after) {
  /** @type {{type: "goal"} | {type: "costume", level: number} | {type: "unit", id: string} | {type: "subject", id: string, rank: string}} */
  let award;
  const out = /** @type {typeof award[]} */ ([]);
  if (!before || !after) return out;
  if (after.today.done && !before.today.done) out.push({ type: "goal" });
  if (after.costume > before.costume) out.push({ type: "costume", level: after.costume });
  for (const id of after.masters) if (!before.masters.includes(id)) out.push({ type: "unit", id });
  for (const [id, rank] of Object.entries(after.subjects)) if (before.subjects[id] !== rank) out.push({ type: "subject", id, rank });
  return out;
}
