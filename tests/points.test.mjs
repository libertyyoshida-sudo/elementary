import test from "node:test";
import assert from "node:assert/strict";
import { carryOver, newAwards, progress } from "../points.js";

const units = [{ id: "m1-shape", s: "math" }, { id: "m1-add", s: "math" }, { id: "j1-kana", s: "japanese" }];
const row = (answered_at, correct = true, item_key = "q:aaaa", unit_id = "m1-shape") => ({ item_key, unit_id, correct, answered_at });
/** n answers to different questions, at noon in Japan */
const quiz = (day, n = 10, right = n, unit = "m1-shape") => Array.from({ length: n }, (_, i) => row(`${day}T03:00:${String(i).padStart(2, "0")}Z`, i < right, `q:${unit}-${day}-${i}`, unit));
const noon = day => `${day}T03:30:00Z`;
const run = (rows, day, carry) => progress(rows, units, noon(day), carry);

// 2026-12-14 is a Monday
test("XP: correct answers, the daily goal and the streak bonus", () => {
  assert.equal(run(quiz("2026-12-14", 9), "2026-12-14").xp, 90);
  assert.equal(run(quiz("2026-12-14", 10), "2026-12-14").xp, 100 + 50 + 5);
  assert.equal(run([...quiz("2026-12-14"), ...quiz("2026-12-15")], "2026-12-15").xp, 100 + 55 + 100 + 60);
});

test("XP: the same fixed question pays once a day, math at most 20 times per unit", () => {
  const same = [row("2026-12-14T01:00:00Z", false), row("2026-12-14T02:00:00Z"), row("2026-12-14T03:00:00Z")];
  assert.equal(run(same, "2026-12-14").xp, 10);
  const math = Array.from({ length: 30 }, (_, i) => row(`2026-12-14T01:00:${String(i).padStart(2, "0")}Z`, true, "gen:m1-add:add20", "m1-add"));
  assert.equal(run(math, "2026-12-14").xp, 200 + 55);
});

test("XP: answering an item that was due pays a review bonus, right or wrong", () => {
  const first = row("2026-12-01T01:00:00Z", false);
  assert.equal(run([first, row("2026-12-02T01:00:00Z", false)], "2026-12-02").xp, 5);
  assert.equal(run([first, row("2026-12-01T02:00:00Z", false)], "2026-12-01").xp, 0);
});

test("the day and the goal turn over at midnight in Japan", () => {
  const rows = [...quiz("2026-12-14", 9), row("2026-12-14T15:00:00Z")]; // 00:00 on the 15th in Japan
  assert.equal(progress(rows, units, "2026-12-14T14:59:59Z").today.done, false);
  assert.deepEqual(progress(rows, units, "2026-12-14T15:00:00Z").today, { answered: 1, goal: 10, done: false });
});

test("streak: today is not missed until it is over", () => {
  const rows = [...quiz("2026-12-14"), ...quiz("2026-12-15")];
  assert.equal(run(rows, "2026-12-16").streak, 2);
});

test("streak: one rest day a week is covered and is not counted; a second one ends it", () => {
  const rows = [...quiz("2026-12-14"), ...quiz("2026-12-16")];
  assert.equal(run(rows, "2026-12-16").streak, 2);
  assert.equal(run(rows, "2026-12-16").restUsed, true);
  assert.equal(run(rows, "2026-12-18").streak, 0);
  assert.equal(run([...rows, ...quiz("2026-12-18")], "2026-12-18").streak, 1);
});

test("streak: the ticket comes back on Monday", () => {
  // rest on Saturday the 19th (one week) and on Monday the 21st (the next week)
  const rows = ["2026-12-18", "2026-12-20", "2026-12-22"].flatMap(d => quiz(d));
  assert.equal(run(rows, "2026-12-22").streak, 3);
  // two days missed in a row across Sunday and Monday use both weeks' tickets; two inside one week do not fit
  assert.equal(run([...quiz("2026-12-19"), ...quiz("2026-12-22")], "2026-12-22").streak, 2);
  assert.equal(run([...quiz("2026-12-15"), ...quiz("2026-12-18")], "2026-12-18").streak, 1);
});

test("unit master: three separate days with 5+ answers at 80%+, and later mistakes do not remove it", () => {
  const days = ["2026-12-01", "2026-12-05", "2026-12-09"];
  const rows = days.flatMap(d => quiz(d, 5, 4));
  assert.deepEqual(run(rows, "2026-12-09").masters, ["m1-shape"]);
  assert.deepEqual(run(rows.slice(0, 10), "2026-12-09").masters, []);
  assert.deepEqual(run(days.flatMap(d => quiz(d, 4)), "2026-12-09").masters, []);
  const later = Array.from({ length: 20 }, (_, i) => row(`2026-12-09T04:00:${String(i).padStart(2, "0")}Z`, false));
  assert.deepEqual(run([...rows, ...later], "2026-12-09").masters, ["m1-shape"]);
});

test("subject badges: bronze for one unit, gold for all of them", () => {
  const master = unit => ["2026-12-01", "2026-12-05", "2026-12-09"].flatMap(d => quiz(d, 5, 5, unit));
  assert.deepEqual(run(master("m1-shape"), "2026-12-09").subjects, { math: "bronze" });
  assert.deepEqual(run([...master("m1-shape"), ...master("m1-add"), ...master("j1-kana")], "2026-12-09").subjects, { math: "gold", japanese: "gold" });
});

test("dropping old rows does not lower XP or remove badges", () => {
  const rows = ["2026-12-01", "2026-12-05", "2026-12-09"].flatMap(d => quiz(d));
  const kept = rows.slice(-5), before = run(rows, "2026-12-09");
  const carry = carryOver(rows, kept);
  const after = run(kept, "2026-12-09", carry);
  assert.equal(after.xp, before.xp);
  assert.deepEqual(after.masters, before.masters);
  assert.equal(run(kept, "2027-06-01", carry).xp, before.xp);
});

test("row order and the device's time zone do not change the result", () => {
  const rows = ["2026-12-14", "2026-12-16"].flatMap(d => quiz(d)), expected = run(rows, "2026-12-16"), zone = process.env.TZ;
  try {
    for (const tz of ["America/New_York", "Pacific/Auckland", "UTC"]) {
      process.env.TZ = tz;
      assert.deepEqual(run([...rows].reverse(), "2026-12-16"), expected);
    }
  } finally {
    if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
  }
});

test("awards: each is reported once, when it is reached, and never without an earlier result", () => {
  const rows = ["2026-12-01", "2026-12-05", "2026-12-09"].flatMap(d => quiz(d));
  const at = n => run(rows.slice(0, n), "2026-12-09");
  assert.deepEqual(newAwards(at(23), at(24)), []);
  assert.deepEqual(newAwards(at(24), at(25)), [{ type: "unit", id: "m1-shape" }, { type: "subject", id: "math", rank: "bronze" }]);
  assert.deepEqual(newAwards(at(29), at(30)), [{ type: "goal" }]);
  assert.deepEqual(newAwards(at(30), at(30)), []);
  assert.deepEqual(newAwards(null, at(30)), []);
});

test("Hoot's outfit grows with XP and each new item is reported once", () => {
  const none = run([], "2026-12-14"), carry = xp => run([], "2026-12-14", { xp, masters: [] });
  assert.deepEqual([0, 499, 500, 1500, 4000, 10000, 99999].map(xp => carry(xp).costume), [0, 0, 1, 2, 3, 4, 4]);
  assert.deepEqual(newAwards(none, carry(500)), [{ type: "costume", level: 1 }]);
  assert.deepEqual(newAwards(carry(500), carry(510)), []);
});
