// Gives every fixed question an id that never changes, so editing the wording does not cut its learning history.
// A new question gets the same value the old way of naming it would have given (first 16 hex digits of SHA-256 of "<unit id>\n<question>"),
// so answers recorded before ids existed still belong to the same question. Run: npm run ids
import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { formatUnit } from "./lib/unit-format.mjs";

const dir = fileURLToPath(new URL("../content/units/", import.meta.url));
let added = 0, files = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".json"))) {
  const unit = JSON.parse(fs.readFileSync(dir + f, "utf8"));
  if (!unit.qs?.some(q => q.length < 5)) continue;
  unit.qs = unit.qs.map(q => {
    if (q.length >= 5) return q;
    added++;
    return [...q, crypto.createHash("sha256").update(`${unit.id}\n${q[0]}`).digest("hex").slice(0, 16)];
  });
  fs.writeFileSync(dir + f, formatUnit(unit));
  files++;
}
console.log(`added ${added} ids in ${files} files`);
