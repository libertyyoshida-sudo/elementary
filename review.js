// "Today's review", "My memory" and today's goal: everything app.js shows that is worked out from the answer log.
import { newAwards, progress } from "./points.js";
import { curve, dueItems, forecast, replay, retrievability, unitAverages } from "./memory.js";

const fixed = new Map(); // item_key -> question, for every unit with fixed questions
let latest = 0;
let before = null; // the previous points of the same owner, to notice what an answer has just reached

async function started() {
  while (!window.UNITS || !window.ER_SYNC) await new Promise(r => setTimeout(r, 100));
}

// only the units the learner has answered are fetched
async function questionsOf(unitIds) {
  const units = Object.fromEntries(window.UNITS.map(u => [u.id, u]));
  await Promise.all([...new Set(unitIds)].filter(id => units[id] && !units[id].gen).map(id => window.ER_UNITS.load(id).catch(e => console.warn(e))));
  for (const id of unitIds) for (const [q, a, w, x, qid] of units[id]?.qs ?? []) fixed.set(`q:${qid}`, { q, a, w, x, id: qid, u: id });
}

async function update() {
  const call = ++latest;
  await started();
  const rows = window.ER_SYNC.history();
  if (rows) await questionsOf(rows.map(r => r.unit_id));
  if (call !== latest) return; // a newer log arrived meanwhile
  const unit = Object.fromEntries(window.UNITS.map(u => [u.id, u]));
  // a new visitor starts from zero; after login, wait for the account's log rather than show zeros
  const log = rows ?? (window.ER_AUTH.userId() ? null : []);
  const points = log && progress(log, window.UNITS, new Date(), window.ER_SYNC.carry());
  if (!rows) { window.ER_REVIEW = { due: null, memory: null, points }; }
  else {
    // items whose unit or question has since changed cannot be asked, so they are left out of everything
    const items = replay(rows), asks = new Map();
    for (const [key, { unit_id }] of items) {
      const u = unit[unit_id];
      if (!key.startsWith("gen:") && fixed.has(key)) asks.set(key, { question: fixed.get(key) });
      else if (u?.gen && key === `gen:${u.id}:${u.gen}`) asks.set(key, { unit: u.id, gen: u.gen });
      else items.delete(key);
    }
    const now = new Date();
    window.ER_REVIEW = {
      points,
      due: dueItems(items, now).map(d => asks.get(d.item_key)),
      memory: {
        forecast: forecast(items, now),
        units: unitAverages(items, now),
        items: [...items].map(([key, item]) => ({ key, unit_id: item.unit_id, label: asks.get(key).question?.q ?? "Calculation practice", r: retrievability(item, now) })).sort((a, b) => a.r - b.r),
        curve: key => curve(items.get(key), now),
      },
    };
  }
  const awards = newAwards(before, points);
  before = points;
  document.dispatchEvent(new CustomEvent("er:review"));
  if (awards.length) document.dispatchEvent(new CustomEvent("er:award", { detail: awards }));
}

document.addEventListener("er:history", () => update().catch(e => console.warn(e)));
// logging in or out switches between the account's log and this browser's own
document.addEventListener("er:data", () => { before = null; update().catch(e => console.warn(e)); });
// a tab left open overnight gets the new day's list
document.addEventListener("visibilitychange", () => { if (!document.hidden && window.ER_REVIEW) update().catch(e => console.warn(e)); });
update().catch(e => console.warn(e));
