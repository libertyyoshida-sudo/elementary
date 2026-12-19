// Loads content/index.json and every unit, then starts app.js with SUBJECTS and UNITS as globals.
(async () => {
  try {
    const get = async url => { const res = await fetch(url); if (!res.ok) throw new Error(`${url}: ${res.status}`); return res.json(); };
    const index = await get("content/index.json");
    const units = await Promise.all(index.units.map(id => get(`content/units/${id}.json`)));
    Object.assign(window, { SUBJECTS: index.subjects, UNITS: units });
    const app = document.createElement("script");
    app.src = "app.js";
    document.body.append(app);
  } catch (e) {
    console.error(e);
    document.querySelector("#app").innerHTML = `<p class="wrap">Could not load the lessons. If you opened this file directly, run <code>npm start</code> and open the address it shows.</p>`;
  }
})();
