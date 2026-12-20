// "Today's review": turns the answer log into the list of questions that are due. app.js shows it.
import { dueItems, replay } from "./memory.js";

const fixed = new Map(); // item_key -> question, for every unit with fixed questions
let ready = false, latest = 0;

async function questions() {
  while (!window.UNITS || !window.ER_SYNC) await new Promise(r => setTimeout(r, 100));
  if (ready) return;
  for (const u of window.UNITS)
    if (!u.gen) for (const [q, a, w, x] of u.qs) fixed.set(await window.ER_SYNC.itemKey(u.id, null, q), { q, a, w, x, u: u.id });
  ready = true;
}

async function update() {
  const call = ++latest;
  await questions();
  if (call !== latest) return; // a newer log arrived meanwhile
  const rows = window.ER_SYNC.history();
  const unit = Object.fromEntries(window.UNITS.map(u => [u.id, u]));
  // items whose unit or question has since changed cannot be asked, so they are dropped before the limit
  const due = rows && dueItems(replay(rows), new Date(), Infinity)
    .map(({ item_key, unit_id }) => {
      if (!item_key.startsWith("gen:")) return fixed.has(item_key) ? { question: fixed.get(item_key) } : null;
      const u = unit[unit_id];
      return u?.gen && item_key === `gen:${u.id}:${u.gen}` ? { unit: u.id, gen: u.gen } : null;
    })
    .filter(Boolean)
    .slice(0, 10);
  window.ER_REVIEW = { due };
  document.dispatchEvent(new CustomEvent("er:review"));
}

document.addEventListener("er:history", () => update().catch(e => console.warn(e)));
// logging in or out switches between the account's log and this browser's own
document.addEventListener("er:data", () => update().catch(e => console.warn(e)));
// a tab left open overnight gets the new day's list
document.addEventListener("visibilitychange", () => { if (!document.hidden && window.ER_REVIEW) update().catch(e => console.warn(e)); });
if (window.ER_SYNC?.history()) update().catch(e => console.warn(e));
