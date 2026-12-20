import test from "node:test";
import assert from "node:assert/strict";
import { curve, dailyRatings, dueItems, forecast, jstDay, replay, retrievability, TARGET, unitAverages } from "../memory.js";

const row = (answered_at, correct = true, item_key = "q:aaaa", unit_id = "m1-shape") => ({ item_key, unit_id, correct, answered_at });
const later = (time, days) => new Date(Date.parse(time) + days * 86400_000).toISOString();
const start = "2026-12-01T01:00:00Z";

test("a day starts at midnight in Japan", () => {
  assert.equal(jstDay("2026-12-01T14:59:59Z"), "2026-12-01");
  assert.equal(jstDay("2026-12-01T15:00:00Z"), "2026-12-02");
  assert.equal(dailyRatings([row("2026-12-01T14:59:00Z"), row("2026-12-01T15:01:00Z")]).length, 2);
});

test("a fixed question counts only the first answer of the day, whatever the row order", () => {
  const ratings = dailyRatings([row("2026-12-01T03:00:00Z", true), row("2026-12-01T01:00:00Z", false)]);
  assert.deepEqual(ratings.map(r => r.remembered), [false]);
});

test("math passes a day at 80% correct", () => {
  const day = right => Array.from({ length: 10 }, (_, i) => row(`2026-12-01T01:00:0${i}Z`, i < right, "gen:m1-add:add20", "m1-add"));
  assert.equal(dailyRatings(day(8))[0].remembered, true);
  assert.equal(dailyRatings(day(7))[0].remembered, false);
});

test("the same log gives the same state", () => {
  const rows = [row(start), row(later(start, 3), false), row(later(start, 5))];
  assert.deepEqual(replay(rows), replay([...rows].reverse()));
});

test("the chance of remembering falls with time and is higher after a success than a failure", () => {
  const good = replay([row(start, true)]).get("q:aaaa"), bad = replay([row(start, false)]).get("q:aaaa");
  assert.equal(retrievability(good, start), 1);
  assert.ok(retrievability(good, later(start, 10)) < retrievability(good, later(start, 2)));
  assert.ok(retrievability(good, later(start, 5)) > retrievability(bad, later(start, 5)));
});

test("due: below the target only, weakest first, at most the limit", () => {
  const rows = [row(start, false, "q:bad"), row(start, true, "q:good"), row(later(start, 29), true, "q:fresh")];
  const due = dueItems(replay(rows), later(start, 30));
  assert.deepEqual(due.map(d => d.item_key), ["q:bad", "q:good"]);
  assert.ok(due.every(d => d.r < TARGET));
  assert.equal(dueItems(replay(rows), later(start, 30), 1).length, 1);
});

test("an item answered today leaves today's list, even when answered wrong", () => {
  const now = later(start, 30);
  assert.equal(dueItems(replay([row(start, false)]), now).length, 1);
  assert.equal(dueItems(replay([row(start, false), row(now, false)]), now).length, 0);
});

const mixed = () => replay([row(start, false, "q:bad"), row(start, true, "q:good"), row(later(start, 29), true, "q:fresh", "m1-add")]);

test("forecast: today matches the due list and each later day adds only newly due items", () => {
  const items = mixed(), now = later(start, 3);
  const days = forecast(items, now, 30);
  assert.equal(days.length, 31);
  assert.equal(days[0].count, dueItems(items, now, Infinity).length);
  const total = days.reduce((n, d) => n + d.count, 0);
  const end = Date.parse(`${jstDay(now)}T23:59:59+09:00`) + 30 * 86400_000;
  assert.equal(total, [...items.values()].filter(i => retrievability(i, end) < TARGET).length);
});

test("unit bars are the average of their items", () => {
  const items = mixed(), now = later(start, 40);
  const shape = unitAverages(items, now).find(u => u.unit_id === "m1-shape");
  assert.equal(shape.n, 2);
  assert.equal(shape.r, (retrievability(items.get("q:bad"), now) + retrievability(items.get("q:good"), now)) / 2);
});

test("the curve starts at the last review and agrees with the calculated chance today", () => {
  const item = mixed().get("q:good"), now = later(start, 50);
  const points = curve(item, now);
  assert.equal(points[0].r, 1);
  assert.equal(points.length, 65);
  assert.equal(points[50].r, retrievability(item, now));
});
