import fs from "node:fs";
const dir = new URL("../content/units/", import.meta.url);
const longest = ([, a, w]) => a.length > Math.max(...w.map(x => x.length));
const shortest = ([, a, w]) => a.length < Math.min(...w.map(x => x.length));
const load = f => JSON.parse(fs.readFileSync(new URL(f, dir), "utf8"));
const args = process.argv.slice(2);
const units = fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(load).filter(u => Array.isArray(u.qs) && u.qs.length && u.status !== "unreviewed");
const pct = (a, b) => Math.round((a / b) * 100);

if (args.length && !args[0].startsWith("--")) {
  for (const id of args) {
    const u = units.find(x => x.id === id);
    if (!u) { console.log(`${id}: no fixed questions`); continue; }
    const list = fn => u.qs.map((q, i) => (fn(q) ? i + 1 : 0)).filter(Boolean);
    const L = list(longest), S = list(shortest);
    console.log(`${id} (${u.qs.length} questions): correct strictly longest ${L.length}: Q${L.join(", Q")} | strictly shortest ${S.length}: Q${S.join(", Q")}`);
  }
} else {
  const max = Number((args.find(a => a.startsWith("--max=")) ?? "--max=0.4").slice(6));
  const rows = units.map(u => [u.id, u.qs.length, u.qs.filter(longest).length, u.qs.filter(shortest).length]);
  const n = rows.reduce((s, r) => s + r[1], 0), l = rows.reduce((s, r) => s + r[2], 0), s = rows.reduce((x, r) => x + r[3], 0);
  console.log(`correct answer strictly longest: ${l}/${n} (${pct(l, n)}%), strictly shortest: ${s}/${n} (${pct(s, n)}%); by chance each is about 25%`);
  const over = rows.filter(r => Math.max(r[2], r[3]) / r[1] > max).sort((a, b) => Math.max(b[2], b[3]) / b[1] - Math.max(a[2], a[3]) / a[1]);
  console.log(`units where longest or shortest is above ${pct(max, 1)}%: ${over.length} of ${rows.length}`);
  for (const r of over.slice(0, 80)) console.log(`  ${r[0]} longest ${r[2]}/${r[1]}, shortest ${r[3]}/${r[1]}`);
  if (args.includes("--strict") && over.length) process.exit(1);
}
