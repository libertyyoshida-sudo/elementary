// Rebuilds content/catalog.json from the unit files. Run after adding or changing a unit: npm run catalog
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { formatCatalog } from "./lib/catalog.mjs";

const dir = fileURLToPath(new URL("../content/", import.meta.url));
const index = JSON.parse(fs.readFileSync(dir + "index.json", "utf8"));
const units = index.units.map(id => JSON.parse(fs.readFileSync(`${dir}units/${id}.json`, "utf8")));
fs.writeFileSync(dir + "catalog.json", formatCatalog(index, units));
console.log(`catalog: ${units.length} units`);
