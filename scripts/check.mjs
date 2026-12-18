// Fast self-check for the question bank and math generators. Run: npm run check
// Prints only failures, so it is cheap to read in an agent loop.
import fs from "node:fs";
import vm from "node:vm";
const dir = new URL("..", import.meta.url).pathname;
const read = f => fs.readFileSync(dir + f, "utf8");
const app = read("app.js").replace(/\}\s*$/, ";globalThis.GEN=GEN;globalThis.CH=choices;}");
const html = { innerHTML: "" };
const ctx = {
  console, Math, JSON, Set, Object, Array, String, Number, Date,
  document: { querySelector: s => (s === "#app" ? html : { setAttribute() {}, focus() {} }), addEventListener() {}, querySelectorAll: () => [] },
  localStorage: { getItem: () => null, setItem() {} }, window: {}, scrollTo() {},
};
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(read("data.js") + "\n" + read("mascot.js") + "\n" + app + ";globalThis.U=UNITS;globalThis.S=SUBJECTS;", ctx);

const errs = [];
const subj = new Set(ctx.S.map(s => s.id));
const ids = new Set();
for (const u of ctx.U) {
  if (ids.has(u.id)) errs.push(`duplicate id ${u.id}`); ids.add(u.id);
  if (!subj.has(u.s)) errs.push(`${u.id}: unknown subject ${u.s}`);
  if (!(u.g >= 1 && u.g <= 6)) errs.push(`${u.id}: grade must be 1-6`);
  if (!u.gen && !u.qs?.length) errs.push(`${u.id}: needs qs or gen`);
  if (u.gen && !ctx.GEN[u.gen]) errs.push(`${u.id}: generator ${u.gen} not found`);
  for (const q of u.qs || []) {
    if (q.length !== 4 || !Array.isArray(q[2]) || q[2].length !== 3) errs.push(`${u.id}: bad shape: ${q[0]}`);
    else if (q[2].includes(q[1]) || new Set(q[2]).size !== 3) errs.push(`${u.id}: duplicate choice: ${q[0]}`);
  }
}
for (const [k, f] of Object.entries(ctx.GEN)) {
  for (let i = 0; i < 1000; i++) {
    const q = f(), c = ctx.CH(q), s = JSON.stringify(q);
    if (c.length < 3 || c.filter(x => x === q.a).length !== 1 || /NaN|undefined|Infinity|null/.test(s)) { errs.push(`gen ${k}: ${s}`); break; }
  }
}
if (!html.innerHTML) errs.push("home view did not render");
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
console.log(`ok: ${ctx.U.length} units, ${Object.keys(ctx.GEN).length} generators`);
