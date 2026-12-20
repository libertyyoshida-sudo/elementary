import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { grade } from "../explain.js";

const item = unit => JSON.parse(fs.readFileSync(new URL(`../content/units/${unit}.json`, import.meta.url), "utf8")).explain[0];
/** @param {string} unit @param {[string, string][]} cases [answer, level] */
const expect = (unit, cases) => { for (const [answer, level] of cases) assert.equal(grade(answer, item(unit)).level, level, `${unit}: ${answer}`); };

// These examples were used to tune the rules. The accuracy test (explain-eval) uses different ones.
test("case, punctuation and word forms do not matter", () => {
  expect("s4-water", [["ICE EXPANDS!! It is LIGHTER.", "good"], ["The water got bigger when freezing, and ice is less dense", "good"]]);
  expect("s3-light", [["It is collecting the sun light into one small point", "good"], ["The glass gathered sunlight.", "close"]]);
});

test("some ideas are close, none is try again, and missing ideas are named", () => {
  assert.deepEqual(grade("Seeds need water and warmth", item("s5-seed")), { level: "close", missing: [1] });
  expect("s5-seed", [["I don't know", "retry"], ["", "retry"], ["Seeds need water, air and a warm temperature.", "good"]]);
});

test("saying the opposite is never good", () => {
  expect("s4-water", [["Ice does not get bigger but it is lighter", "retry"], ["Water shrinks so ice is lighter", "retry"], ["Water is lighter than ice", "retry"]]);
  expect("s3-light", [["It doesn't gather light into one spot", "retry"]]);
});

test("a negation in another clause does not turn an idea around", () => {
  expect("s4-water", [["It does not sink because it is lighter and it gets bigger", "good"]]);
  expect("s5-seed", [["They do not need light, but water, air and the right temperature", "good"]]);
});

test("reasons that are themselves negative are understood", () => {
  expect("s6-burn", [["There is no more oxygen", "good"], ["There is not enough oxygen", "good"], ["The candle does not need oxygen", "retry"]]);
  expect("s4-moon", [["It is in the north and it doesn't move", "good"]]);
  expect("s5-dissolve", [["The salt does not disappear so the weight does not change", "good"]]);
});
