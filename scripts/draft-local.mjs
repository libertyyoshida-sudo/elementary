// Draft new units with a local AI model (Ollama) on your own PC: no API fees and no Claude credits.
// Setup once: install Ollama (https://ollama.com), then `ollama pull qwen3:8b`.
// Usage: node scripts/draft-local.mjs 5 science "Dissolving" "もののとけ方"
//        node scripts/draft-local.mjs --explain <unit id>   (one "explain" question for a unit that already exists)
// Writes content/drafts/<id>.json. Review it, remove "draft", move it to content/units/, add the id to content/index.json, then run `npm run check`.
import fs from "node:fs";
import { formatUnit } from "./lib/unit-format.mjs";

const model = process.env.OLLAMA_MODEL || "qwen3:8b";
const host = process.env.OLLAMA_HOST || "http://127.0.0.1:11434";

async function ask(prompt) {
  const res = await fetch(`${host}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, prompt, stream: false, format: "json", think: false }),
  }).catch(e => { console.error(`Cannot reach Ollama at ${host}. Is it running?\n${e.message}`); process.exit(1); });
  if (!res.ok) { console.error(`Ollama error ${res.status}: ${await res.text()}`); process.exit(1); }
  try { return JSON.parse((await res.json()).response); } catch { console.error("The model did not return valid JSON. Run it again."); process.exit(1); }
}

if (process.argv[2] === "--explain") {
  const unit = JSON.parse(fs.readFileSync(`content/units/${process.argv[3]}.json`, "utf8"));
  const facts = unit.qs.map(([q, a, , x]) => `- ${q} ${a}. ${x}`).join("\n");
  const item = await ask(`You write one "explain in your own words" question for Japanese elementary school children (grade ${unit.g}) who study science in simple English.
Unit: ${unit.t} (${unit.ja}). Facts taught in this unit:
${facts}
Return JSON only:
{"q": "one why or how question about these facts",
 "ideas": [["key idea word or short phrase", "another way to say it", "another way", "another way"], 2 or 3 such lists],
 "hints": ["a short question that leads the child to the first idea without giving the answer", one per idea],
 "model": "a model answer in 1 or 2 short sentences that uses one phrase from every list"}
Each list is one idea the answer must contain. Phrases are 1 to 3 words. Use only facts from elementary school textbooks.`);
  fs.mkdirSync("content/drafts", { recursive: true });
  fs.writeFileSync(`content/drafts/${unit.id}.explain.json`, JSON.stringify(item, null, 1) + "\n");
  console.log(`${unit.id}: ${JSON.stringify(item)}`);
  process.exit(0);
}

const [grade, subject, title, ja] = process.argv.slice(2);
if (!grade || !subject || !title) {
  console.error('Usage: node scripts/draft-local.mjs <grade 1-6> <math|japanese|science|social|english|life> "<English title>" "<日本語の単元名>"');
  process.exit(1);
}

const prompt = `You write study content for Japanese elementary school children (grade ${grade}) who learn every subject in English.
Unit: ${title} (${ja || ""}), subject: ${subject}.
Use only facts found in Japanese elementary school textbooks. Use simple English.
Return JSON only, with this shape:
{"words": [["English word", "日本語"], ...4 to 8 items],
 "qs": [["question", "correct answer", ["wrong 1", "wrong 2", "wrong 3"], "one-sentence explanation"], ...6 to 8 items],
 "explain": [{"q": "a why or how question", "ideas": [["key idea", "synonym", ...], ...2 to 4 ideas], "model": "a model answer in 1-3 sentences"}, ...2 items]}
Wrong answers must come from common mistakes. At least 2 questions must ask why or how.`;

const body = await ask(prompt);

const prefix = { social: "o" }[subject] || subject[0];
const id = `${prefix}${grade}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
const unit = { id, g: +grade, s: subject, t: title, ja: ja || "", ...body, draft: true };
fs.mkdirSync("content/drafts", { recursive: true });
fs.writeFileSync(`content/drafts/${id}.json`, formatUnit(unit));
console.log(`Wrote content/drafts/${id}.json – check the facts before you use it.`);
