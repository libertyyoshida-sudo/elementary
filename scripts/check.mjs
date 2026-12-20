// Fast self-check for the content (JSON schema + rules) and the math generators. Run: npm run check
// Prints only failures, so it is cheap to read in an agent loop.
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { formatCatalog } from "./lib/catalog.mjs";
import { duplicatesAcross, qualityIssues } from "./lib/quality.mjs";


const legacy = new Set(JSON.parse(fs.readFileSync(new URL("./lib/legacy-units.json", import.meta.url), "utf8")));

const dir = fileURLToPath(new URL("..", import.meta.url));
const read = f => fs.readFileSync(dir + f, "utf8");
const errs = [];
const json = f => { try { return JSON.parse(read(f)); } catch (e) { errs.push(`${f}: invalid JSON (${e.message})`); return null; } };

const ajv = new Ajv2020({ allErrors: true, strictTuples: false });
const validate = {
  index: ajv.compile(json("content/schema/index.schema.json")),
  curriculum: ajv.compile(json("content/schema/curriculum.schema.json")),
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
  // only a confirmed unit is "checked"; "unreviewed" is for the units that existed before status was added
  if (u.status === "checked" && !u.checked) errs.push(`${f}: a checked unit needs the date it was checked ("checked": "YYYY-MM-DD")`);
  if (u.status !== "checked" && u.checked) errs.push(`${f}: has a "checked" date but is not checked`);
  if (u.status === "unreviewed" && !legacy.has(u.id)) errs.push(`${f}: a new unit starts as "draft" ("unreviewed" is only for units that existed before status was added)`);
  // draft and checked units must meet the quality rules; the units that existed before are listed by npm run quality
  if (u.status !== "unreviewed") for (const m of qualityIssues(u)) errs.push(`${f}: ${m}`);
  units.push(u);
}

for (const d of duplicatesAcross(units)) {
  const status = Object.fromEntries(units.map(u => [u.id, u.status]));
  if (status[d.unit] !== "unreviewed" || status[d.other] !== "unreviewed") errs.push(`content/units/${d.unit}.json: ${d.message}`);
}

const app = read("app.js").replace(/\}\s*$/, ";globalThis.GEN=GEN;globalThis.CH=choices;}");
const html = { innerHTML: "" };
const ctx = {
  console, Math, JSON, Set, Object, Array, String, Number, Date,
  SUBJECTS: subjects, UNITS: units.map(u => ({ ...u, nw: u.words.length, n: u.qs?.length ?? 0 })),
  document: { querySelector: s => (s === "#app" ? html : { setAttribute() {}, focus() {} }), addEventListener() {}, querySelectorAll: () => [] },
  localStorage: { getItem: () => null, setItem() {} }, window: { ER_UNITS: { load: async id => units.find(u => u.id === id) } }, scrollTo() {},
};
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(read("mascot.js") + "\n" + app, ctx);

const subj = new Set(subjects.map(s => s.id));

// content/catalog.json is what the app loads first; it must match the unit files
if (index && files.length === listed.length && fs.existsSync(dir + "content/catalog.json") && read("content/catalog.json").replace(/\r\n/g, "\n") !== formatCatalog(index, units)) errs.push("content/catalog.json is out of date (run npm run catalog)");
else if (!fs.existsSync(dir + "content/catalog.json")) errs.push("content/catalog.json is missing (run npm run catalog)");

// fixed questions: an id each, never shared (editing a question keeps its id; npm run ids adds missing ones)
const seenIds = new Map();
for (const u of units) for (const q of u.qs || []) {
  if (!q[4]) { errs.push(`${u.id}: question without an id (run npm run ids): ${q[0]}`); continue; }
  if (seenIds.has(q[4])) errs.push(`${u.id}: question id ${q[4]} is also used in ${seenIds.get(q[4])}: ${q[0]}`);
  seenIds.set(q[4], u.id);
}

// every unit file belongs to the curriculum list, with the same subject and grade
const curriculum = json("content/curriculum.json");
if (curriculum && !validate.curriculum(curriculum)) errs.push(...schemaErrs("content/curriculum.json", validate.curriculum));
else if (curriculum) {
  const planned = new Map();
  for (const e of curriculum.entries) {
    if (planned.has(e.id)) errs.push(`content/curriculum.json: duplicate id ${e.id}`);
    planned.set(e.id, e);
    if (!subj.has(e.s)) errs.push(`content/curriculum.json: ${e.id} has unknown subject ${e.s}`);
    if (+e.id[1] !== e.g) errs.push(`content/curriculum.json: grade in id ${e.id} differs from g (${e.g})`);
  }
  for (const u of units) {
    const e = planned.get(u.id);
    if (!e) errs.push(`${u.id}: not in content/curriculum.json (add it there first)`);
    else if (e.s !== u.s || e.g !== u.g) errs.push(`${u.id}: subject or grade differs from content/curriculum.json`);
  }
}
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
