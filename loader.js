// Loads content/catalog.json (subjects and one short line per unit), then starts app.js.
// A unit's questions and words come from content/units/<id>.json only when it is needed: window.ER_UNITS.load(id).
(async () => {
  try {
    const get = async url => { const res = await fetch(url); if (!res.ok) throw new Error(`${url}: ${res.status}`); return res.json(); };
    const catalog = await get("content/catalog.json");
    // units that are not confirmed yet stay hidden unless the address ends in ?draft=1
    const draft = new URLSearchParams(location.search).has("draft");
    catalog.units = catalog.units.filter(u => draft || u.status !== "draft");
    const byId = new Map(catalog.units.map(u => [u.id, u])), loading = new Map();
    // the same unit object is filled in, so every place that holds it sees the questions
    const load = id => {
      const unit = byId.get(id);
      if (!unit || unit.loaded) return Promise.resolve(unit);
      if (!loading.has(id)) loading.set(id, get(`content/units/${id}.json`).then(full => Object.assign(unit, full, { loaded: true })).finally(() => loading.delete(id)));
      return loading.get(id);
    };
    Object.assign(window, { SUBJECTS: catalog.subjects, UNITS: catalog.units, ER_UNITS: { load }, ER_DRAFT: draft });
    const app = document.createElement("script");
    app.src = "app.js";
    document.body.append(app);
  } catch (e) {
    console.error(e);
    document.querySelector("#app").innerHTML = `<p class="wrap">Could not load the lessons. If you opened this file directly, run <code>npm start</code> and open the address it shows.</p>`;
  }
})();
