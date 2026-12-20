import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import crypto from "node:crypto";

const legacy = (unit, question) => "q:" + crypto.createHash("sha256").update(`${unit}\n${question}`).digest("hex").slice(0, 16);

// sync.js is a browser script: run it against a small stand-in for the page
function load(units) {
  const window = { UNITS: units, ER_AUTH: { userId: () => null }, addEventListener() {} };
  const ctx = {
    window, console, crypto: crypto.webcrypto, TextEncoder, Uint8Array, Array, Promise, JSON, Date, Set, Map, CustomEvent: class {},
    document: { addEventListener() {}, dispatchEvent() {} }, localStorage: { getItem: () => null, setItem() {} },
  };
  vm.runInNewContext(fs.readFileSync(new URL("../sync.js", import.meta.url), "utf8"), ctx);
  return window.ER_SYNC.itemKey;
}
const unit = { id: "u1-test", qs: [["Old wording?", "a", ["b", "c", "d"], "x", "0123456789abcdef"], ["Never given an id?", "a", ["b", "c", "d"], "x"]] };

test("a fixed question is named by its id, and editing its wording does not change the name", async () => {
  const itemKey = load([unit]);
  assert.equal(await itemKey("u1-test", null, "Old wording?", "0123456789abcdef"), "q:0123456789abcdef");
  assert.equal(await itemKey("u1-test", null, "Old wording?"), "q:0123456789abcdef"); // an older saved mistake has no id
  assert.equal(await itemKey("u1-test", null, "New wording?", "0123456789abcdef"), "q:0123456789abcdef");
});

test("without an id the name is worked out from the wording, as before ids existed", async () => {
  const itemKey = load([unit]);
  assert.equal(await itemKey("u1-test", null, "Never given an id?"), legacy("u1-test", "Never given an id?"));
});

test("math keeps its name per unit and generator", async () => {
  assert.equal(await load([unit])("m1-add", "add20", "What is 1 + 2?"), "gen:m1-add:add20");
});

test("every question in the content has a well-formed, unique id", () => {
  const seen = new Set();
  for (const f of fs.readdirSync(new URL("../content/units/", import.meta.url))) {
    const u = JSON.parse(fs.readFileSync(new URL(`../content/units/${f}`, import.meta.url), "utf8"));
    for (const q of u.qs || []) { assert.match(q[4], /^[0-9a-f]{16}$/); assert.ok(!seen.has(q[4]), q[4]); seen.add(q[4]); }
  }
  assert.ok(seen.size >= 244);
});
