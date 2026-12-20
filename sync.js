// Review log: answers given while logged in are queued in the browser, then sent in one write when the quiz
// is left (finished or abandoned), on the next visit, after login, or when the network returns.
(() => {
  const KEY = "er-queue", MAX = 2000, BATCH = 500;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = q => { try { localStorage.setItem(KEY, JSON.stringify(q.slice(-MAX))); } catch {} };

  async function itemKey(unitId, gen, question) {
    if (gen) return `gen:${unitId}:${gen}`;
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${unitId}\n${question}`)));
    return "q:" + Array.from(hash.slice(0, 8), b => b.toString(16).padStart(2, "0")).join("");
  }

  let quizId = null, adding = Promise.resolve(), sending = null;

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

  document.addEventListener("er:quizstart", () => { quizId = null; });
  document.addEventListener("er:answer", e => {
    const userId = window.ER_AUTH.userId();
    if (!userId) return;
    const { unitId, gen, question, correct } = /** @type {CustomEvent} */ (e).detail;
    const row = { id: crypto.randomUUID(), user_id: userId, quiz_id: quizId ??= crypto.randomUUID(), unit_id: unitId, correct, answered_at: new Date().toISOString() };
    adding = adding.then(async () => save([...load(), { ...row, item_key: await itemKey(unitId, gen, question) }])).catch(err => console.warn(err));
  });
  document.addEventListener("er:quizend", flush);
  document.addEventListener("er:login", flush);
  window.addEventListener("online", flush);
  window.ER_SYNC = { flush };
})();
