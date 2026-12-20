// One unit per file, one word / question per line, so diffs stay small and readable.
const KEYS = ["id", "g", "s", "t", "ja", "status", "checked", "gen", "words", "qs", "explain"];

export function formatUnit(unit) {
  const keys = [...KEYS.filter(k => k in unit), ...Object.keys(unit).filter(k => !KEYS.includes(k))];
  const lines = keys.map(k => {
    const v = unit[k];
    if (Array.isArray(v) && v.length) return `  ${JSON.stringify(k)}: [\n${v.map(x => "    " + JSON.stringify(x)).join(",\n")}\n  ]`;
    return `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`;
  });
  return `{\n${lines.join(",\n")}\n}\n`;
}
