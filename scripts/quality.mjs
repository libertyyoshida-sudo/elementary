// Lists the quality problems of every unit, including the unreviewed ones that npm run check does not fail on. Run: npm run quality
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { duplicatesAcross, qualityIssues } from "./lib/quality.mjs";

const dir = fileURLToPath(new URL("../content/units/", import.meta.url));
const units = fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(f => JSON.parse(fs.readFileSync(dir + f, "utf8")));
const by = Object.fromEntries(units.map(u => [u.id, qualityIssues(u)]));
for (const d of duplicatesAcross(units)) by[d.unit].push(d.message);
let total = 0, bad = 0;
for (const u of units) {
  if (!by[u.id].length) continue;
  bad++; total += by[u.id].length;
  console.log(`${u.id} (${u.status}): ${by[u.id].length}`);
  if (process.argv.includes("--all")) for (const m of by[u.id]) console.log("  " + m);
}
console.log(`\n${total} problems in ${bad} of ${units.length} units${process.argv.includes("--all") ? "" : " (add --all to list them)"}`);
