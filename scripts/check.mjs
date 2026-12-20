// Fast self-check for the content (JSON schema + rules) and the math generators. Run: npm run check
// Prints only failures, so it is cheap to read in an agent loop.
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { grade } from "../explain.js";

const dir = fileURLToPath(new URL("..", import.meta.url));
const read = f => fs.readFileSync(dir + f, "utf8");
const errs = [];
const json = f => { try { return JSON.parse(read(f)); } catch (e) { errs.push(`${f}: invalid JSON (${e.message})`); return null; } };

const ajv = new Ajv2020({ allErrors: true });
const validate = {
  index: ajv.compile(json("content/schema/index.schema.json")),
  unit: /** @type {import("ajv").ValidateFunction<Unit>} */ (ajv.compile(json("content/schema/unit.schema.json"))),
};
const schemaErrs = (f, v) => v.errors.map(e => `${f}: ${e.instancePath || "/"} ${e.message}`);

const index = json("content/index.json");
if (index && !validate.index(index)) errs.push(...schemaErrs("content/index.json", validate.index));
const subjects = index?.subjects ?? [];
const listed = index?.units ?? [];
const files = fs.readdirSync(dir + "content/units").filter(f => f.endsWith(".json")).map(f => f.slice(0, -5));
for (const id of files) if (!listed.includes(id)) errs.push(`content/units/${id}.json is not listed in content/index.json`);
for (const id of listed) if (!files.includes(id)) errs.push(`content/index.json lists ${id}, but content/units/${id}.json is missing`);

const units = [];
for (const id of listed.filter(id => files.includes(id))) {
  const f = `content/units/${id}.json`, u = json(f);
  if (!u) continue;
  if (!validate.unit(u)) { errs.push(...schemaErrs(f, validate.unit)); continue; }
  if (u.id !== id) errs.push(`${f}: id "${u.id}" must match the file name`);
  if (+u.id[1] !== u.g) errs.push(`${f}: grade in id (${u.id[1]}) differs from g (${u.g})`);
  for (const e of u.explain || []) {
    if (e.hints.length !== e.ideas.length) errs.push(`${f}: explain needs one hint per idea: ${e.q}`);
    if (grade(e.model, e).level !== "good") errs.push(`${f}: the model answer is not graded good: ${e.model}`);
    if (grade(e.q, e).level === "good") errs.push(`${f}: copying the question is graded good: ${e.q}`);
  }
  units.push(u);
}

const app = read("app.js").replace(/\}\s*$/, ";globalThis.GEN=GEN;globalThis.CH=choices;}");
const html = { innerHTML: "" };
const ctx = {
  console, Math, JSON, Set, Object, Array, String, Number, Date,
  SUBJECTS: subjects, UNITS: units,
  document: { querySelector: s => (s === "#app" ? html : { setAttribute() {}, focus() {} }), addEventListener() {}, querySelectorAll: () => [] },
  localStorage: { getItem: () => null, setItem() {} }, window: {}, scrollTo() {},
};
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(read("mascot.js") + "\n" + app, ctx);

const subj = new Set(subjects.map(s => s.id));
for (const u of units) {
  if (!subj.has(u.s)) errs.push(`${u.id}: unknown subject ${u.s}`);
  if (u.gen && !ctx.GEN[u.gen]) errs.push(`${u.id}: generator ${u.gen} not found`);
  for (const q of u.qs || []) if (q[2].includes(q[1])) errs.push(`${u.id}: correct answer is also a wrong choice: ${q[0]}`);
}
for (const [k, f] of Object.entries(ctx.GEN)) {
  for (let i = 0; i < 1000; i++) {
    const q = f(), c = ctx.CH(q), s = JSON.stringify(q);
    if (c.length < 3 || c.filter(x => x === q.a).length !== 1 || /NaN|undefined|Infinity|null/.test(s)) { errs.push(`gen ${k}: ${s}`); break; }
  }
}
if (!html.innerHTML) errs.push("home view did not render");
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
console.log(`ok: ${units.length} units, ${Object.keys(ctx.GEN).length} generators`);
