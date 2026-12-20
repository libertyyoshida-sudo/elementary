// Accuracy of explain.js against a person's judgement (docs/explain-eval.csv). The rules must not be tuned on these answers.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { grade } from "../explain.js";

const LEVELS = { 良い: "good", "○": "good", "〇": "good", 惜しい: "close", "△": "close", 間違い: "retry", もう一度: "retry", "×": "retry" };

function csv(text) {
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], row = rows.at(-1);
    if (quoted) {
      if (c !== '"') row[row.length - 1] += c;
      else if (text[i + 1] === '"') row[row.length - 1] += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows.filter(r => r.join(""));
}

// Excel may save the file back as Shift_JIS
const bytes = fs.readFileSync(new URL("../docs/explain-eval.csv", import.meta.url));
let text;
try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { text = new TextDecoder("shift_jis").decode(bytes); }
const examples = csv(text).slice(1).map(([no, unit, , , answer, judgement = ""]) => ({ no, unit, answer, judgement: judgement.trim() }));
const judged = examples.filter(e => e.judgement);
const skip = judged.length < 30 && `only ${judged.length} of ${examples.length} answers have been judged (30 needed)`;

test("explain grading agrees with a person on 80% or more, and rarely calls a wrong answer good", { skip }, () => {
  const results = judged.map(e => {
    assert.ok(LEVELS[e.judgement], `no. ${e.no}: unknown judgement "${e.judgement}"`);
    const item = JSON.parse(fs.readFileSync(new URL(`../content/units/${e.unit}.json`, import.meta.url), "utf8")).explain[0];
    return { ...e, human: LEVELS[e.judgement], app: grade(e.answer, item).level };
  });
  const differ = results.filter(r => r.app !== r.human).map(r => `no.${r.no} person=${r.human} app=${r.app}: ${r.answer}`).join("\n");
  const agreement = 1 - results.filter(r => r.app !== r.human).length / results.length;
  const wrong = results.filter(r => r.human === "retry"), passed = wrong.filter(r => r.app === "good").length;
  assert.ok(agreement >= 0.8, `agreement ${(agreement * 100).toFixed(0)}%\n${differ}`);
  assert.ok(passed <= wrong.length * 0.1, `${passed} of ${wrong.length} wrong answers were called good\n${differ}`);
});
