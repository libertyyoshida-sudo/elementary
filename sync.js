// Review log: answers given while logged in are queued in the browser, then sent in one write when the quiz
// is left (finished or abandoned), on the next visit, after login, or when the network returns.
// After login it also reads the account's records back, so another device shows the same stars and mistakes.
// Without login, answers are kept in this browser only (for today's review) and are never sent.
(() => {
  const KEY = "er-queue", MAX = 2000, BATCH = 500;
  const LOCAL = "er-local-log", CARRY = "er-local-carry", LOCAL_MAX = 5000, LOCAL_KEEP = 4500;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = q => { try { localStorage.setItem(KEY, JSON.stringify(q.slice(-MAX))); } catch {} };

  // A fixed question is named by its id in the unit file, which stays when the wording is edited.
  // Without one (an older saved mistake), the id is looked up by the wording, and only then worked out from it as before.
  async function itemKey(unitId, gen, question, id) {
    if (gen) return `gen:${unitId}:${gen}`;
    if (!id) { await window.ER_UNITS?.load(unitId).catch(() => {}); id = window.UNITS?.find(u => u.id === unitId)?.qs?.find(q => q[0] === question)?.[4]; }
    if (id) return `q:${id}`;
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${unitId}\n${question}`)));
    return "q:" + Array.from(hash.slice(0, 8), b => b.toString(16).padStart(2, "0")).join("");
  }

  let quizId = null, adding = Promise.resolve(), sending = null;
  // the account's answer log, plus what was answered on this page since (by id, so nothing counts twice)
  let cloud = [], cloudUser = null, added = [];
  const history = () => {
    const userId = window.ER_AUTH.userId();
    if (!userId) { const local = read(LOCAL, []); return local.length ? local : null; } // never mixed with an account's log
    if (userId !== cloudUser) return null;
    const known = new Set(cloud.map(r => r.id));
    return cloud.concat(added.filter(r => r.user_id === userId && !known.has(r.id)));
  };
  const changed = () => document.dispatchEvent(new CustomEvent("er:history"));

  async function send() {
    await adding;
    const userId = window.ER_AUTH.userId();
    // only this user's answers: on a shared device, another user's wait until they log in again
    const rows = load().filter(r => r.user_id === userId).slice(0, BATCH);
    if (!userId || !rows.length) return;
    const client = await window.ER_AUTH.client();
    // ids are made here, so sending the same rows twice cannot create duplicates
    const { error } = await client.from("reviews").upsert(rows, { onConflict: "id", ignoreDuplicates: true });
    if (error) throw error;
    const sent = new Set(rows.map(r => r.id));
    save(load().filter(r => !sent.has(r.id)));
  }
  const flush = () => sending ??= send().catch(e => console.warn("Answers kept for later:", e?.message || e)).finally(() => { sending = null; });

  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const check = ({ data, error }) => { if (error) throw error; return data; };
  const higher = (...maps) => maps.reduce((out, m) => { for (const [k, v] of Object.entries(m || {})) out[k] = Math.max(out[k] ?? 0, Number(v) || 0); return out; }, {});
  // app.js and the units load on their own schedule
  const units = async () => { while (!window.UNITS) await new Promise(r => setTimeout(r, 100)); return Object.fromEntries(window.UNITS.map(u => [u.id, u])); };

  // Best scores made on this device before login go to the first account that logs in here, once
  async function importDeviceBest(client, userId) {
    const device = read("er-best", {}), owner = read("er-imported", null);
    if (!Object.keys(device).length || (owner && owner !== userId)) return;
    check(await client.from("profiles").upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true }));
    check(await client.from("profiles").update({ legacy_best: device, legacy_imported_at: new Date().toISOString() }).eq("user_id", userId).is("legacy_imported_at", null));
    write("er-imported", userId);
  }

  async function pull() {
    await flush();
    const userId = window.ER_AUTH.userId();
    if (!userId) return;
    const client = await window.ER_AUTH.client();
    await importDeviceBest(client, userId);
    const profile = check(await client.from("profiles").select("legacy_best").eq("user_id", userId));
    const rows = [];
    for (let from = 0, page; !page || page.length === 1000; from += 1000) {
      page = check(await client.from("reviews").select("id,quiz_id,unit_id,item_key,correct,answered_at").order("answered_at").order("id").range(from, from + 999));
      rows.push(...page);
    }
    const unit = await units();
    if (window.ER_AUTH.userId() !== userId) return;
    cloud = rows; cloudUser = userId; changed();

    // A best score counts only for a finished quiz on one unit
    const quizzes = new Map();
    for (const r of rows) quizzes.set(r.quiz_id, [...(quizzes.get(r.quiz_id) || []), r]);
    const scored = {};
    for (const quiz of quizzes.values()) {
      const id = quiz[0].unit_id, u = unit[id];
      if (!u || quiz.some(r => r.unit_id !== id) || quiz.length !== (u.gen ? 10 : Math.min(10, u.n))) continue;
      scored[id] = Math.max(scored[id] ?? 0, Math.round(quiz.filter(r => r.correct).length / quiz.length * 100));
    }

    // Fixed questions can be rebuilt from their key; random math questions cannot
    const latest = new Map(rows.map(r => [r.item_key, r.correct]));
    const known = new Map();
    for (const id of new Set([...rows.map(r => r.unit_id), ...read(`er-miss:${userId}`, []).map(m => m.u)])) {
      if (unit[id] && !unit[id].gen) await window.ER_UNITS.load(id).catch(e => console.warn(e));
      for (const [q, a, w, x, qid] of (!unit[id]?.gen && unit[id]?.qs) || []) known.set(await itemKey(id, null, q, qid), { q, a, w, x, id: qid, u: id });
    }

    if (window.ER_AUTH.userId() !== userId) return; // logged out meanwhile
    const solved = new Set([...known].filter(([key]) => latest.get(key) === true).map(([, m]) => m.u + m.q));
    const miss = read(`er-miss:${userId}`, []).filter(m => !solved.has(m.u + m.q));
    for (const [key, m] of known) if (latest.get(key) === false && !miss.some(o => o.u === m.u && o.q === m.q)) miss.push(m);
    write(`er-miss:${userId}`, miss.slice(-100));
    write(`er-best:${userId}`, higher(read(`er-best:${userId}`, {}), profile[0]?.legacy_best, scored));
    document.dispatchEvent(new CustomEvent("er:data"));
  }

  // Logout: drop what came from the account. Math mistakes exist only here, so they stay under the user's key.
  function forget() {
    cloud = []; cloudUser = null; added = []; changed();
    const userId = window.ER_AUTH.userId();
    if (!userId) return;
    const math = new Set((window.UNITS || []).filter(u => u.gen).map(u => u.id));
    write(`er-miss:${userId}`, read(`er-miss:${userId}`, []).filter(m => math.has(m.u)));
    try { localStorage.removeItem(`er-best:${userId}`); } catch {}
  }

  // Account deleted: nothing of it stays in this browser
  function erase() {
    cloud = []; cloudUser = null; added = []; changed();
    const userId = window.ER_AUTH.userId();
    if (!userId) return;
    save(load().filter(r => r.user_id !== userId));
    try {
      for (const k of [`er-best:${userId}`, `er-miss:${userId}`]) localStorage.removeItem(k);
      if (read("er-imported", null) === userId) localStorage.removeItem("er-imported");
    } catch {}
  }

  document.addEventListener("er:quizstart", () => { quizId = null; });
  document.addEventListener("er:answer", e => {
    const userId = window.ER_AUTH.userId();
    const { unitId, gen, question, id, correct } = /** @type {CustomEvent} */ (e).detail;
    const answered_at = new Date().toISOString();
    if (!userId) {
      adding = adding.then(async () => {
        let rows = [...read(LOCAL, []), { unit_id: unitId, item_key: await itemKey(unitId, gen, question, id), correct, answered_at }];
        if (rows.length > LOCAL_MAX) { // drop a block of old rows, keeping the XP and badges they earned
          const kept = rows.slice(-LOCAL_KEEP);
          const { carryOver } = await import("./points.js");
          write(CARRY, carryOver(rows, kept, read(CARRY, null)));
          rows = kept;
        }
        write(LOCAL, rows);
        changed();
      }).catch(err => console.warn(err));
      return;
    }
    const row = { id: crypto.randomUUID(), user_id: userId, quiz_id: quizId ??= crypto.randomUUID(), unit_id: unitId, correct, answered_at };
    adding = adding.then(async () => {
      const full = { ...row, item_key: await itemKey(unitId, gen, question, id) };
      save([...load(), full]);
      added.push(full);
      changed();
    }).catch(err => console.warn(err));
  });
  document.addEventListener("er:quizend", flush);
  document.addEventListener("er:login", () => pull().catch(e => console.warn("Could not load your records:", e?.message || e)));
  window.addEventListener("online", flush);
  // XP and badges kept from rows that were dropped; only the browser's own log is ever trimmed
  const carry = () => window.ER_AUTH.userId() ? null : read(CARRY, null);
  window.ER_SYNC = { flush, forget, erase, history, carry, itemKey };
})();
