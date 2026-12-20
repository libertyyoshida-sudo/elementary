// Prints how much of content/curriculum.json already has a unit file: subject x grade. Run: npm run coverage
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("..", import.meta.url));
const read = f => JSON.parse(fs.readFileSync(dir + f, "utf8"));
const { entries } = read("content/curriculum.json"), { subjects } = read("content/index.json");
const status = Object.fromEntries(fs.readdirSync(dir + "content/units").map(f => [f.replace(/\.json$/, ""), read(`content/units/${f}`).status]));
const have = new Set(Object.keys(status));
const sure = id => status[id] === "checked";
const grades = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const cell = (s, g) => { const e = entries.filter(x => x.s === s && x.g === g), n = e.filter(x => have.has(x.id)).length; return e.length ? `${n}/${e.length}` : "-"; };
const pad = (t, n) => String(t).padStart(n);
console.log(["subject".padEnd(10), ...grades.map(g => pad(`G${g}`, 6)), pad("total", 8)].join(""));
for (const s of subjects) {
  const e = entries.filter(x => x.s === s.id), n = e.filter(x => have.has(x.id)).length;
  console.log([s.id.padEnd(10), ...grades.map(g => pad(cell(s.id, g), 6)), pad(`${n}/${e.length}`, 8)].join(""));
}
const n = entries.filter(x => have.has(x.id)).length;
const by = st => Object.values(status).filter(s => s === st).length;
console.log(`\nunits with a file: ${n} of ${entries.length} planned (${Math.round(n / entries.length * 100)}%)`);
console.log(`checked: ${by("checked")}   unreviewed (shown, not yet confirmed): ${by("unreviewed")}   beta (shown, tagged): ${by("beta")}   draft (hidden): ${by("draft")}`);
