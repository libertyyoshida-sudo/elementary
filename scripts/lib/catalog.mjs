// content/catalog.json: what the home screen needs about every unit (not the questions), so the app loads a unit's file only when it is used.
export const metaOf = u => ({ id: u.id, g: u.g, s: u.s, t: u.t, ja: u.ja, status: u.status, ...(u.gen ? { gen: u.gen } : {}), nw: u.words.length, n: u.qs?.length ?? 0 });

/** @param {{subjects: unknown[], units: string[]}} index @param {{id: string}[]} units */
export function formatCatalog(index, units) {
  const byId = new Map(units.map(u => [u.id, u]));
  const list = index.units.filter(id => byId.has(id)).map(id => "  " + JSON.stringify(metaOf(byId.get(id))));
  return `{\n "subjects": ${JSON.stringify(index.subjects)},\n "units": [\n${list.join(",\n")}\n ]\n}\n`;
}
