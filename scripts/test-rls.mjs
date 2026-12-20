// RLS test against a Neon TEST branch (never production: it creates users and rows). Run: npm run test:rls
// .env needs NEON_TEST_AUTH_URL and NEON_TEST_DATA_URL (public URLs, no passwords).
import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const AUTH = process.env.NEON_TEST_AUTH_URL?.replace(/\/+$/, "");
const DATA = process.env.NEON_TEST_DATA_URL?.replace(/\/+$/, "");
if (!AUTH || !DATA) { console.error("Set NEON_TEST_AUTH_URL and NEON_TEST_DATA_URL (test branch) in .env"); process.exit(1); }

let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : `  -> ${JSON.stringify(detail)}`}`);
};

async function signUp(label) {
  const email = `rls-${label}-${Date.now()}@example.com`, password = crypto.randomUUID();
  const headers = { "Content-Type": "application/json", Origin: "http://localhost:3000" };
  let cookie = "";
  for (const [path, body] of [["/sign-up/email", { email, password, name: label }], ["/sign-in/email", { email, password }]]) {
    const res = await fetch(AUTH + path, { method: "POST", headers, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`${path} ${res.status}: ${await res.text()}`);
    cookie = res.headers.getSetCookie().map(c => c.split(";")[0]).join("; ") || cookie;
  }
  const res = await fetch(`${AUTH}/get-session`, { headers: { Cookie: cookie, Origin: headers.Origin } });
  const token = res.headers.get("set-auth-jwt");
  if (!token) throw new Error(`no set-auth-jwt header from get-session (${res.status})`);
  const sub = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).sub;
  return { token, id: String(sub), email, password };
}

async function api(user, path, method = "GET", body) {
  const headers = { "Content-Type": "application/json", Prefer: "return=representation" };
  if (user) headers.Authorization = `Bearer ${user.token}`;
  const res = await fetch(`${DATA}/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}
const rows = r => (r.status < 300 && Array.isArray(r.data) ? r.data.length : -1);
const denied = r => r.status === 401 || r.status === 403;

// Static check: every table created by a migration must enable RLS
const dir = fileURLToPath(new URL("../db/migrations/", import.meta.url));
const sql = fs.readdirSync(dir).filter(f => f.endsWith(".sql")).map(f => fs.readFileSync(dir + f, "utf8")).join("\n").replace(/--.*$/gm, "");
for (const [, table] of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(\w+)/gi))
  check(`migrations enable RLS on ${table}`, new RegExp(`alter\\s+table\\s+${table}\\s+enable\\s+row\\s+level\\s+security`, "i").test(sql), "missing");

const a = await signUp("a"), b = await signUp("b");
const review = extra => ({ id: crypto.randomUUID(), quiz_id: crypto.randomUUID(), unit_id: "m1-add", item_key: "gen:m1-add:add20", correct: true, answered_at: new Date().toISOString(), ...extra });
const own = review();
const cases = [
  ["reviews", `id=eq.${own.id}`, own, { correct: false }, review({ user_id: a.id })],
  ["profiles", `user_id=eq.${encodeURIComponent(a.id)}`, { display_name: "owner", legacy_best: { "m1-add": 90 }, legacy_imported_at: new Date().toISOString() }, { display_name: "hacked" }, { user_id: a.id }],
];

for (const [table, filter, mine, change, forged] of cases) {
  // Positive controls first: without them "B sees nothing" proves nothing
  let r = await api(a, table, "POST", mine);
  check(`${table}: A can insert own row`, rows(r) === 1, r);
  const before = await api(a, `${table}?${filter}`);
  check(`${table}: A can read own row`, rows(before) === 1, before);

  r = await api(b, `${table}?${filter}`);
  check(`${table}: B cannot read A's row`, rows(r) === 0, r);
  r = await api(b, `${table}?${filter}`, "PATCH", change);
  check(`${table}: B cannot update A's row`, rows(r) === 0, r);
  r = await api(b, `${table}?${filter}`, "DELETE");
  check(`${table}: B cannot delete A's row`, rows(r) === 0, r);
  if (table === "profiles") await api(a, `${table}?${filter}`, "DELETE"); // so the forged insert cannot fail on the key alone
  r = await api(b, table, "POST", forged);
  check(`${table}: B cannot insert as A`, denied(r), r);
  if (table === "profiles") await api(a, table, "POST", mine);

  const after = await api(a, `${table}?${filter}`);
  check(`${table}: A's row is intact`, rows(after) === 1 && Object.keys(change).every(k => after.data[0][k] !== change[k]), after);
  r = await api(null, table);
  check(`${table}: no token -> 401`, r.status === 401, r);
  await api(a, `${table}?${filter}`, "DELETE");
}

// Per-user row limit (0002)
for (let i = 0; i < 40; i++) await api(a, "reviews", "POST", Array.from({ length: 500 }, () => review()));
let r = await api(a, "reviews", "POST", review());
check("limit: the 20,001st answer is rejected", r.status >= 400 && /limit/.test(JSON.stringify(r.data)), r);

// Account deletion (0002): removes only the caller
await api(b, "reviews", "POST", review());
r = await api(null, "rpc/delete_my_account", "POST", {});
check("delete: no token is refused", r.status === 401, r);
for (const [label, user] of /** @type {const} */ ([["a", a], ["b", b]])) {
  r = await api(user, "rpc/delete_my_account", "POST", {});
  check(`delete: ${label} can delete own account`, r.status < 300, r);
  const res = await fetch(`${AUTH}/sign-in/email`, { method: "POST", headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" }, body: JSON.stringify({ email: user.email, password: user.password }) });
  check(`delete: ${label} can no longer log in`, res.status === 401, res.status);
  const left = await api(user, "reviews?select=id&limit=1"); // the old token lives on for a few minutes
  check(`delete: ${label}'s answers are gone`, rows(left) === 0, left);
  if (label === "a") check("delete: the other account is untouched", rows(await api(b, "reviews?select=id&limit=1")) === 1, "b's row is missing");
}

console.log(failed ? `${failed} failed` : "all RLS checks passed");
process.exit(failed ? 1 : 0);
