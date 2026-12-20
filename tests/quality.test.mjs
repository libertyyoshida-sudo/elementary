import test from "node:test";
import assert from "node:assert/strict";
import { duplicatesAcross, qualityIssues } from "../scripts/lib/quality.mjs";

/** @returns {any[]} */
const q = (n) => [`What is number ${n}?`, `answer ${n}`, [`wrong ${n}a`, `wrong ${n}b`, `wrong ${n}c`], `Because ${n}.`, "0".repeat(16)];
/** @param {any} [qs] @param {any} [extra] */
const unit = (qs, extra = {}) => ({ id: "s5-test", g: 5, s: "science", t: "Test", ja: "テスト", status: "draft", words: [["word", "単語"]], qs, ...extra });
/** @param {any} u */
const has = (u, text) => qualityIssues(u).some(m => m.includes(text));

test("a clean unit has no issues", () => assert.deepEqual(qualityIssues(unit([q(1), q(2)])), []));

test("the same question twice, in any case or punctuation, is reported", () => {
  const dup = q(2); dup[0] = "WHAT is   number 1";
  assert.ok(has(unit([q(1), dup]), "same question as Q1"));
});

test("two choices that mean the same are reported", () => {
  const x = q(1); x[2][0] = "Answer 1.";
  assert.ok(has(unit([x]), "two choices mean the same"));
});

test("signs and numbers still tell choices and questions apart", () => {
  const n = q(1); n[0] = "What is -3 + 5?"; n[1] = "2"; n[2] = ["-2", "8", "-8"];
  const m = q(2); m[0] = "What is -3 - 5?"; m[1] = "-8"; m[2] = ["2", "8", "-2"];
  const dec = q(3); dec[1] = "0.5"; dec[2] = ["5", "0.05", "50"];
  assert.deepEqual(qualityIssues(unit([n, m, dec])), []);
});

test("Japanese is allowed only in the translation, in brackets, and in Japanese-language units", () => {
  const bad = q(1); bad[3] = "join = 入る.";
  assert.ok(has(unit([bad]), "Japanese outside brackets"));
  const gloss = q(1); gloss[1] = "pistil (めしべ)";
  assert.deepEqual(qualityIssues(unit([gloss])), []);
  assert.deepEqual(qualityIssues(unit([bad], { s: "japanese" })), []);
  assert.ok(has(unit([q(1)], { words: [["花 flower", "花"]] }), "English side has Japanese"));
});

test("too long text, extra spaces and repeated words are reported", () => {
  const long = q(1); long[0] = "x".repeat(201);
  assert.ok(has(unit([long]), "characters"));
  const spaced = q(1); spaced[1] = " answer ";
  assert.ok(has(unit([spaced]), "extra spaces"));
  assert.ok(has(unit([q(1)], { words: [["Word", "a"], ["word", "b"]] }), "listed twice"));
});

test("only a checked unit needs 20 questions and 8 words; a generator unit needs no questions", () => {
  assert.ok(!has(unit([q(1)]), "needs"));
  assert.ok(has(unit([q(1)], { status: "checked" }), "20 or more questions"));
  assert.ok(has(unit([q(1)], { status: "checked" }), "8 or more words"));
  const full = unit(Array.from({ length: 20 }, (_, i) => q(i)), { status: "checked", words: Array.from({ length: 8 }, (_, i) => [`word${i}`, "語"]) });
  assert.deepEqual(qualityIssues(full), []);
  assert.ok(!has({ ...unit(undefined, { status: "checked", gen: "add20", words: full.words }), qs: undefined }, "questions"));
});

test("the same question in two units is reported", () => {
  const a = { ...unit([q(1)]), id: "s5-a" }, b = { ...unit([q(1)]), id: "s5-b" };
  assert.deepEqual(duplicatesAcross([a, b]).map(d => [d.unit, d.other]), [["s5-b", "s5-a"]]);
  assert.deepEqual(duplicatesAcross([a, { ...a }]), []);
});
