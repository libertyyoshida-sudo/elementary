{
// ───────── helpers ─────────
const $ = s => document.querySelector(s);
const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const num = x => String(+x.toFixed(4));
const frac = (n, d) => { const g = gcd(n, d); n /= g; d /= g; return d === 1 ? String(n) : `${n}/${d}`; };
const pad = m => String(m).padStart(2, "0");
// grades 1-6 are elementary school; 7-9 are junior high school 1-3 (中1-中3)
const gradeName = n => n <= 6 ? `Grade ${n}` : `Junior high ${n - 6}`;
const gradeJa = n => n <= 6 ? `${n}年` : `中${n - 6}`;
const gradeTag = n => n <= 6 ? `G${n}` : `JH${n - 6}`;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// Wrong numeric choices near the answer
function near(ans, unit = "", extra = []) {
  const set = new Set([ans]); const out = [];
  const step = Number.isInteger(ans) ? 1 : 0.1;
  const cands = [...extra, ans + step, ans - step, ans + 10 * step, ans - 10 * step, ans + 2 * step, ans * 2, ans + 5 * step, ans - 2 * step];
  for (const c of cands) { const v = +(+c).toFixed(4); if (v >= 0 && !set.has(v) && out.length < 3) { set.add(v); out.push(v); } }
  return { a: num(ans) + unit, w: out.map(v => num(v) + unit) };
}
const Q = (q, ans, x, unit = "", extra = [], svg) => ({ q, ...near(ans, unit, extra), x, svg });

function clockSvg(h, m) {
  const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
  const hand = (a, len, w) => `<line x1="60" y1="60" x2="${60 + len * Math.sin(a * Math.PI / 180)}" y2="${60 - len * Math.cos(a * Math.PI / 180)}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/>`;
  const nums = Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * 30 * Math.PI / 180; return `<text x="${60 + 44 * Math.sin(a)}" y="${64 + -44 * Math.cos(a)}" text-anchor="middle" font-size="12" fill="currentColor">${i + 1}</text>`; }).join("");
  return `<svg viewBox="0 0 120 120" width="160" height="160" role="img" aria-label="clock"><circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" stroke-width="3"/>${nums}${hand(ha, 22, 5)}${hand(ma, 33, 3)}<circle cx="60" cy="60" r="3" fill="currentColor"/></svg>`;
}

// ───────── math generators ─────────
const pf = ts => { let s = ""; for (const [c, v] of ts) { if (!c) continue; const ab = Math.abs(c), body = v ? (ab === 1 ? "" : ab) + v : String(ab); s += s ? (c < 0 ? " - " : " + ") + body : (c < 0 ? "-" : "") + body; } return s || "0"; };
const QS = (q, a, cands, x) => {
  a = String(a); const w = [];
  for (const c of cands) { const s = String(c); if (s !== a && !w.includes(s) && !/NaN|undefined|Infinity/.test(s)) w.push(s); }
  if (/^-?\d+$/.test(a)) for (let k = 1; w.length < 3; k++) for (const s of [String(+a + k), String(+a - k)]) if (s !== a && !w.includes(s) && w.length < 3) w.push(s);
  return { q, a, w: w.length > 3 ? shuffle(w).slice(0, 3) : w, x };
};
const GEN = {
  add20() { const a = r(1, 10), b = r(1, 10); return Q(`What is ${a} + ${b}?`, a + b, `${a} + ${b} = ${a + b}`); },
  sub20() { const a = r(10, 20), b = r(1, a); return Q(`What is ${a} − ${b}?`, a - b, `${a} − ${b} = ${a - b}`); },
  clock() {
    const h = r(1, 12), half = Math.random() < .5, m = half ? 30 : 0;
    const say = (h, half) => half ? `half past ${h}` : `${h} o'clock`;
    const a = say(h, half), w = new Set();
    while (w.size < 3) { const c = say(pick([h, h % 12 + 1, (h + 10) % 12 + 1, r(1, 12)]), Math.random() < .5); if (c !== a) w.add(c); }
    return { q: "What time is it?", a, w: [...w], x: half ? `The long hand points to 6, so it is half past ${h} (${h}:30).` : `The long hand points to 12, so it is ${h} o'clock.`, svg: clockSvg(h, m) };
  },
  addsub100() {
    if (Math.random() < .5) { const a = r(10, 89), b = r(10, 99 - a); return Q(`What is ${a} + ${b}?`, a + b, `${a} + ${b} = ${a + b}`, "", [a + b - 10, a + b + 10]); }
    const a = r(30, 99), b = r(10, a - 1); return Q(`What is ${a} − ${b}?`, a - b, `${a} − ${b} = ${a - b}`, "", [a - b + 10]);
  },
  times() { const a = r(1, 9), b = r(1, 9); return Q(`What is ${a} × ${b}?`, a * b, `${a} × ${b} = ${a * b}`, "", [a * (b + 1), a * (b - 1), (a + 1) * b]); },
  length() {
    const t = r(0, 2);
    if (t === 0) { const c = r(2, 20); return Q(`How many millimeters are in ${c} cm?`, c * 10, `1 cm = 10 mm, so ${c} cm = ${c * 10} mm.`, " mm", [c * 100, c]); }
    if (t === 1) { const c = r(1, 15), m = r(1, 9); return Q(`${c} cm ${m} mm = how many mm?`, c * 10 + m, `${c} cm = ${c * 10} mm, plus ${m} mm = ${c * 10 + m} mm.`, " mm", [c + m, c * 100 + m]); }
    const m = r(1, 5), c = r(1, 99); return Q(`${m} m ${c} cm = how many cm?`, m * 100 + c, `1 m = 100 cm, so ${m} m ${c} cm = ${m * 100 + c} cm.`, " cm", [m * 10 + c, m + c]);
  },
  div() {
    const b = r(2, 9), q = r(1, 9);
    if (Math.random() < .6) { const a = b * q; return Q(`What is ${a} ÷ ${b}?`, q, `${b} × ${q} = ${a}, so ${a} ÷ ${b} = ${q}.`, "", [q + 1, q + 2, q - 1]); }
    const d = r(3, 9), rem = r(1, d - 1), a = d * q + rem, ans = `${q} remainder ${rem}`, rem2 = rem < d - 1 ? rem + 1 : rem - 1;
    const w = [`${q + 1} remainder ${rem}`, `${q} remainder ${rem2}`, `${q + 2} remainder ${rem}`];
    return { q: `What is ${a} ÷ ${d}?`, a: ans, w, x: `${d} × ${q} = ${d * q}, and ${a} − ${d * q} = ${rem}. The remainder must be smaller than ${d}. So ${q} remainder ${rem}.` };
  },
  mul2() { const a = r(11, 99), b = r(2, 9); return Q(`What is ${a} × ${b}?`, a * b, `${a} × ${b} = ${a * b}`, "", [a * b + 10, a * b - 10, a * b + b]); },
  fracBasic() {
    const n = r(3, 8), k = r(1, n - 1);
    if (Math.random() < .5) { const a = `${k}/${n}`; return { q: `A cake is cut into ${n} equal pieces. You eat ${k}. What fraction did you eat?`, a, w: [`${n}/${k}`, `${k}/${n + 1}`, `${n - k}/${n}`].filter(s => s !== a).concat([`1/${k + n}`]).slice(0, 3), x: `${k} of ${n} equal pieces is ${k}/${n}.` }; }
    const d1 = r(2, 9); let d2 = r(2, 9); while (d2 === d1) d2 = r(2, 9);
    const a = `1/${Math.min(d1, d2)}`; return { q: `Which is bigger: 1/${d1} or 1/${d2}?`, a, w: [`1/${Math.max(d1, d2)}`, "They are the same.", "You can't tell."], x: `When the top number is 1, the smaller bottom number gives bigger pieces.` };
  },
  duration() {
    const h = r(7, 15), m = pick([0, 10, 15, 20, 30, 40, 45]), add = pick([15, 20, 25, 30, 40, 45, 50]);
    const tot = h * 60 + m + add, eh = Math.floor(tot / 60), em = tot % 60, a = `${eh}:${pad(em)}`;
    const w = [`${eh + 1}:${pad(em)}`, `${h}:${pad((m + add) % 100 % 60)}`, `${eh}:${pad((em + 10) % 60)}`].filter(s => s !== a);
    while (w.length < 3) w.push(`${eh - 1}:${pad(em)}`);
    return { q: `A movie starts at ${h}:${pad(m)}. It is ${add} minutes long. When does it end?`, a, w: [...new Set(w)].slice(0, 3), x: `${h}:${pad(m)} + ${add} minutes = ${a}. Remember 60 minutes = 1 hour.` };
  },
  longdiv() { const b = r(11, 30), q = r(2, 30), a = b * q; return Q(`What is ${a} ÷ ${b}?`, q, `${b} × ${q} = ${a}, so ${a} ÷ ${b} = ${q}.`); },
  decAdd() {
    const a = r(1, 99), b = r(1, 99);
    if (Math.random() < .5) return Q(`What is ${num(a / 10)} + ${num(b / 10)}?`, (a + b) / 10, `Line up the decimal points: ${num(a / 10)} + ${num(b / 10)} = ${num((a + b) / 10)}`, "", [(a + b) / 100 * 10 + 1]);
    const [x, y] = a > b ? [a, b] : [b, a + 0]; return Q(`What is ${num(x / 10)} − ${num(y / 10)}?`, (x - y) / 10, `Line up the decimal points: ${num(x / 10)} − ${num(y / 10)} = ${num((x - y) / 10)}`);
  },
  areaRect() {
    if (Math.random() < .3) { const s = r(2, 15); return Q(`A square has sides of ${s} cm. What is its area?`, s * s, `Area = side × side = ${s} × ${s} = ${s * s} cm².`, " cm²", [s * 4]); }
    const l = r(3, 20), w = r(2, 12); return Q(`A rectangle is ${l} cm long and ${w} cm wide. What is its area?`, l * w, `Area = length × width = ${l} × ${w} = ${l * w} cm².`, " cm²", [2 * (l + w), l + w]);
  },
  angle() {
    const t = r(0, 2);
    if (t === 0) { const a = r(20, 90), b = r(20, 180 - a); return Q(`An angle of ${a}° and an angle of ${b}° are put side by side. What is the total angle?`, a + b, `Add the angles: ${a} + ${b} = ${a + b}°.`, "°", [Math.abs(a - b), 360 - a - b]); }
    if (t === 1) { const a = r(10, 170); return Q(`Two angles make a straight line. One is ${a}°. What is the other?`, 180 - a, `A straight line is 180°. 180 − ${a} = ${180 - a}°.`, "°", [360 - a, 90 - a > 0 ? 90 - a : 200 - a]); }
    return { q: "How many degrees is a right angle?", a: "90°", w: ["180°", "45°", "360°"], x: "A right angle (直角) is 90°." };
  },
  round() {
    const n = r(1000, 9999);
    if (Math.random() < .5) { const a = Math.round(n / 100) * 100; return Q(`Round ${n} to the nearest hundred.`, a, `Look at the tens digit: 5 or more rounds up, 4 or less rounds down. ${n} → ${a}.`, "", [Math.floor(n / 100) * 100, Math.ceil(n / 100) * 100, Math.round(n / 10) * 10, Math.round(n / 1000) * 1000, a + 200, a - 200].filter(v => v !== a)); }
    const a = Math.round(n / 1000) * 1000; return Q(`Round ${n} to the nearest thousand.`, a, `Look at the hundreds digit: 5 or more rounds up, 4 or less rounds down. ${n} → ${a}.`, "", [Math.floor(n / 1000) * 1000, Math.ceil(n / 1000) * 1000, Math.round(n / 100) * 100, Math.round(n / 10) * 10, a + 2000, a - 2000].filter(v => v !== a));
  },
  decMul() {
    if (Math.random() < .5) { let a = r(11, 99); while (a % 10 === 0) a = r(11, 99); const b = r(2, 9); return Q(`What is ${num(a / 10)} × ${b}?`, a * b / 10, `${a} × ${b} = ${a * b}, then move the decimal point 1 place to the left: ${num(a * b / 10)}.`, "", [a * b / 100, a * b]); }
    const a = r(2, 9), b = r(2, 9); return Q(`What is ${num(a / 10)} × ${num(b / 10)}?`, a * b / 100, `${a} × ${b} = ${a * b}, then move the decimal point 2 places: ${num(a * b / 100)}.`, "", [a * b / 10, a * b / 1000]);
  },
  fracAdd() {
    const d1 = pick([2, 3, 4, 5, 6]), d2 = pick([2, 3, 4, 6, 8].filter(v => v !== d1)), n1 = r(1, d1 - 1), n2 = r(1, d2 - 1);
    const sub = Math.random() < .4 && n1 * d2 > n2 * d1;
    const N = sub ? n1 * d2 - n2 * d1 : n1 * d2 + n2 * d1, D = d1 * d2, a = frac(N, D);
    const w = new Set([frac(sub ? n1 - n2 : n1 + n2, d1 + d2 > 0 ? d1 + d2 : 1), frac(N + 1, D), frac(N, D + d1), frac(Math.max(1, N - 1), D)]); w.delete(a);
    return { q: `What is ${n1}/${d1} ${sub ? "−" : "+"} ${n2}/${d2}?`, a, w: [...w].slice(0, 3), x: `Make the denominators the same (${D}): ${n1 * d2}/${D} ${sub ? "−" : "+"} ${n2 * d1}/${D} = ${N}/${D}${a !== `${N}/${D}` ? ` = ${a}` : ""}.` };
  },
  percent() {
    const N = pick([20, 40, 50, 60, 80, 100, 200, 300, 400, 500]), p = pick([10, 20, 25, 50, 75].filter(p => N * p % 100 === 0));
    if (Math.random() < .6) return Q(`What is ${p}% of ${N}?`, N * p / 100, `${p}% = ${num(p / 100)}. ${N} × ${num(p / 100)} = ${N * p / 100}.`, "", [N * p / 10, p, N - N * p / 100]);
    const price = N * (N < 100 ? 50 : 10), s = price * p / 100; return Q(`A shirt costs ${price} yen. It is ${p}% off. How much do you pay?`, price - s, `${p}% of ${price} is ${s} yen. ${price} − ${s} = ${price - s} yen.`, " yen", [s, price + s, price - 2 * s, price / 2]);
  },
  areaTri() {
    const t = r(0, 2), b = r(2, 15) * 2, h = r(2, 14);
    if (t === 0) return Q(`A triangle has a base of ${b} cm and a height of ${h} cm. What is its area?`, b * h / 2, `Base × height ÷ 2 = ${b} × ${h} ÷ 2 = ${b * h / 2} cm².`, " cm²", [b * h]);
    if (t === 1) return Q(`A parallelogram has a base of ${b} cm and a height of ${h} cm. What is its area?`, b * h, `Base × height = ${b} × ${h} = ${b * h} cm².`, " cm²", [b * h / 2]);
    const top = r(2, Math.min(10, b - 2)), hh = top % 2 ? (h % 2 ? h + 1 : h) : h; return Q(`A trapezoid has a top of ${top} cm, a bottom of ${b} cm and a height of ${hh} cm. What is its area?`, (top + b) * hh / 2, `(Top + bottom) × height ÷ 2 = (${top} + ${b}) × ${hh} ÷ 2 = ${(top + b) * hh / 2} cm².`, " cm²", [(top + b) * hh]);
  },
  average() {
    const n = r(3, 5), avg = r(9, 20), xs = Array.from({ length: n - 1 }, () => avg + r(-2, 2)); xs.push(avg * n - xs.reduce((a, b) => a + b, 0));
    return Q(`Find the average of ${xs.join(", ")}.`, avg, `Total = ${avg * n}. ${avg * n} ÷ ${n} = ${avg}.`, "", [avg * n, avg + 2]);
  },
  fracMulDiv() {
    const b = r(2, 7), d = r(2, 7), a = r(1, b - 1), c = r(1, d - 1);
    if (Math.random() < .5) { const ans = frac(a * c, b * d); const w = new Set([frac(a * d, b * c), frac(a + c, b + d), frac(a * c + 1, b * d)]); w.delete(ans); return { q: `What is ${a}/${b} × ${c}/${d}?`, a: ans, w: [...w].slice(0, 3).concat(["1"]).filter(s => s !== ans).slice(0, 3), x: `Multiply tops and bottoms: ${a * c}/${b * d}${ans !== `${a * c}/${b * d}` ? ` = ${ans}` : ""}.` }; }
    const ans = frac(a * d, b * c); const w = new Set([frac(a * c, b * d), frac(b * c, a * d), frac(a * d + 1, b * c)]); w.delete(ans);
    return { q: `What is ${a}/${b} ÷ ${c}/${d}?`, a: ans, w: [...w].slice(0, 3).concat(["2"]).filter(s => s !== ans).slice(0, 3), x: `Flip the second fraction and multiply: ${a}/${b} × ${d}/${c} = ${a * d}/${b * c}${ans !== `${a * d}/${b * c}` ? ` = ${ans}` : ""}.` };
  },
  ratio() {
    const a = r(1, 9), k = r(2, 8); let b = r(1, 9); while (b === a) b = r(1, 9);
    if (Math.random() < .5) { const g = gcd(a, b), A = a / g, B = b / g, ans = `${A}:${B}`; const w = new Set([`${B}:${A}`, `${A + 1}:${B}`, `${A * k}:${B}`]); w.delete(ans); while (w.size < 3) w.add(`${A}:${B + w.size + 1}`); return { q: `Simplify the ratio ${A * k}:${B * k}.`, a: ans, w: [...w].slice(0, 3), x: `Divide both by ${k}: ${A * k}:${B * k} = ${ans}.` }; }
    return Q(`${a}:${b} = ${a * k}:?`, b * k, `${a} × ${k} = ${a * k}, so ${b} × ${k} = ${b * k}.`, "", [b + k, a * k]);
  },
  circle() {
    const rad = r(1, 10);
    if (Math.random() < .6) return Q(`A circle has a radius of ${rad} cm. What is its area? (π = 3.14)`, rad * rad * 3.14, `Radius × radius × 3.14 = ${rad} × ${rad} × 3.14 = ${num(rad * rad * 3.14)} cm².`, " cm²", [rad * 2 * 3.14, rad * rad * 3.14 * 4]);
    const d = rad * 2; return Q(`A circle has a diameter of ${d} cm. What is its circumference? (π = 3.14)`, d * 3.14, `Diameter × 3.14 = ${d} × 3.14 = ${num(d * 3.14)} cm.`, " cm", [rad * 3.14, rad * rad * 3.14]);
  },
  speed() {
    const k = r(0, 2), t = r(2, 5), s = pick(k === 0 ? [40, 50, 60, 80] : k === 1 ? [60, 80, 100] : [4, 5]), d = s * t;
    if (k === 0) return Q(`A car goes ${s} km per hour for ${t} hours. How far does it go?`, d, `Distance = speed × time = ${s} × ${t} = ${d} km.`, " km", [s + t]);
    if (k === 1) return Q(`A train goes ${d} km in ${t} hours. What is its speed per hour?`, s, `Speed = distance ÷ time = ${d} ÷ ${t} = ${s} km per hour.`, " km/h", [s + t]);
    { const o = Q(`You walk ${d} km at ${s} km per hour. How many hours does it take?`, t, `Time = distance ÷ speed = ${d} ÷ ${s} = ${t} hours.`, " hours", [t + 1, t + 2, t * 2]); return { ...o, w: o.w.map(v => v.replace(/^1 hours$/, "1 hour")) }; }
  },
  decAdd2() {
    const A = r(101, 999), B = r(11, 999), d = x => num(x / 100);
    if (Math.random() < .5) return Q(`What is ${d(A)} + ${d(B)}?`, (A + B) / 100, `Line up the decimal points: ${d(A)} + ${d(B)} = ${d((A + B))}.`, "", [(A + B) / 10, (A + B) / 1000]);
    const [x, y] = A > B ? [A, B] : [B, A]; return Q(`What is ${d(x)} − ${d(y)}?`, (x - y) / 100, `Line up the decimal points: ${d(x)} − ${d(y)} = ${d(x - y)}.`, "", [(x - y) / 10, (x - y) / 1000]);
  },
  decMulDiv() {
    if (Math.random() < .5) { let a = r(11, 99); while (a % 10 === 0) a = r(11, 99); const b = r(2, 9); return Q(`What is ${num(a / 10)} × ${b}?`, a * b / 10, `${a} × ${b} = ${a * b}, then move the decimal point 1 place to the left: ${num(a * b / 10)}.`, "", [a * b / 100, a * b]); }
    let q = r(11, 99); while (q % 10 === 0) q = r(11, 99); const d = r(2, 9);
    return Q(`What is ${num(q * d / 10)} ÷ ${d}?`, q / 10, `${num(q * d / 10)} ÷ ${d} = ${num(q / 10)}, because ${num(q / 10)} × ${d} = ${num(q * d / 10)}.`, "", [q / 100, q]);
  },
  decDiv() {
    if (Math.random() < .5) { const q = r(2, 12), b = r(2, 9); return Q(`What is ${num(q * b / 10)} ÷ ${num(b / 10)}?`, q, `Multiply both numbers by 10: ${q * b} ÷ ${b} = ${q}.`, "", [q / 10, q * 10]); }
    const b = pick([2, 5]), n = r(2, 20), a = n * 10 / b; return Q(`What is ${n} ÷ ${num(b / 10)}?`, a, `Multiply both numbers by 10: ${n * 10} ÷ ${b} = ${a}.`, "", [a / 10, a * 10]);
  },
  order() {
    const t = r(0, 2);
    if (t === 0) { const a = r(2, 9), b = r(2, 9), c = r(2, 9); return Q(`What is ${a} + ${b} × ${c}?`, a + b * c, `Multiply first: ${b} × ${c} = ${b * c}. Then ${a} + ${b * c} = ${a + b * c}.`, "", [(a + b) * c]); }
    if (t === 1) { const a = r(2, 9), b = r(2, 9), c = r(2, 9); return Q(`What is (${a} + ${b}) × ${c}?`, (a + b) * c, `Do the brackets first: ${a} + ${b} = ${a + b}. Then ${a + b} × ${c} = ${(a + b) * c}.`, "", [a + b * c]); }
    const d = r(2, 9), q = r(2, 9), a = d * q + r(1, 20); return Q(`What is ${a} − ${d} × ${q}?`, a - d * q, `Multiply first: ${d} × ${q} = ${d * q}. Then ${a} − ${d * q} = ${a - d * q}.`, "", [(a - d) * q]);
  },
  unknown() {
    const t = r(0, 3), a = r(2, 9), b = r(10, 60);
    if (t === 0) return Q(`□ + ${a} = ${b}. What is □?`, b - a, `□ = ${b} − ${a} = ${b - a}.`, "", [b + a]);
    if (t === 1) return Q(`${b} − □ = ${a}. What is □?`, b - a, `□ = ${b} − ${a} = ${b - a}.`, "", [b + a]);
    const m = r(2, 9), p = r(2, 9);
    if (t === 2) return Q(`□ × ${m} = ${m * p}. What is □?`, p, `□ = ${m * p} ÷ ${m} = ${p}.`, "", [m * p * m]);
    return Q(`□ ÷ ${m} = ${p}. What is □?`, m * p, `□ = ${p} × ${m} = ${m * p}.`, "", [p / m < 1 ? p + m : p / m]);
  },
  integer() {
    const t = r(0, 2); let p = r(2, 9), q = r(2, 9), g = r(2, 6);
    while (p === q || gcd(p, q) !== 1) { p = r(2, 9); q = r(2, 9); }
    const a = g * p, b = g * q;
    if (t === 0) return Q(`What is the greatest common divisor of ${a} and ${b}?`, g, `The biggest number that divides both ${a} and ${b} is ${g}.`, "", [a * b / g, a - b > 0 ? a - b : b - a, 1]);
    if (t === 1) return Q(`What is the least common multiple of ${a} and ${b}?`, a * b / g, `The smallest number that both ${a} and ${b} divide into is ${a * b / g}.`, "", [a * b, g, a + b]);
    const k = r(3, 9), m = r(3, 12); return Q(`Which number is the ${m}th multiple of ${k}?`, k * m, `${k} × ${m} = ${k * m}.`, "", [k + m, k * (m + 1), k * m + 1]);
  },
  fracRed() {
    const g = r(2, 6); let A = r(1, 7), B = r(2, 9); while (A >= B || gcd(A, B) !== 1) { A = r(1, 7); B = r(2, 9); }
    if (Math.random() < .5) { const ans = `${A}/${B}`, w = new Set([`${A + 1}/${B}`, `${A}/${B + 1}`, `${A * g}/${B}`, `${B}/${A}`]); w.delete(ans); return { q: `Reduce ${A * g}/${B * g} to lowest terms.`, a: ans, w: [...w].slice(0, 3), x: `Divide the top and bottom by ${g}: ${A * g}/${B * g} = ${ans}.` }; }
    let d1 = r(2, 6), d2 = r(2, 6); while (d1 === d2) d2 = r(2, 6);
    const L = d1 * d2 / gcd(d1, d2), ans = `${L}`; const w = new Set([`${d1 * d2 * 2}`, `${d1 + d2}`, `${gcd(d1, d2)}`, `${L + d1}`]); w.delete(ans); if (L === d1 * d2) w.add(`${d1 * d2 + L}`);
    return { q: `You add 1/${d1} and 1/${d2}. What is the smallest common denominator?`, a: ans, w: [...w].slice(0, 3), x: `The smallest number that ${d1} and ${d2} both divide into is ${L}.` };
  },
  per() {
    const t = r(0, 1);
    if (t === 0) { const m = r(2, 9), area = r(4, 12) * m; return Q(`${area} people are in a room of ${area / m} m². How many people per m²?`, m, `${area} ÷ ${area / m} = ${m} people per m².`, " people", [area - area / m, area / m]); }
    const km = r(2, 9) * 10, L = r(2, 9), a = km * L; return Q(`A car goes ${a} km using ${L} L of gasoline. How many km per L?`, km, `${a} ÷ ${L} = ${km} km per L.`, " km", [L, a - L]);
  },
  count10() {
    const t = r(0, 2);
    if (t === 0) { const n = r(1, 9); return Q(`What number comes right after ${n}?`, n + 1, `Counting up: ${n}, ${n + 1}. So ${n + 1} comes right after ${n}.`, "", [n - 1, n + 2, n]); }
    if (t === 1) { const n = r(2, 10); return Q(`What number comes right before ${n}?`, n - 1, `Counting down: ${n}, ${n - 1}. So ${n - 1} comes right before ${n}.`, "", [n + 1, n - 2, n]); }
    const a = r(1, 10); let b = r(1, 10); while (b === a) b = r(1, 10);
    return Q(`Which number is bigger, ${a} or ${b}?`, Math.max(a, b), `${Math.max(a, b)} comes later when we count, so it is bigger than ${Math.min(a, b)}.`, "", [Math.min(a, b), Math.max(a, b) + 1, Math.min(a, b) - 1]);
  },
  decompose() {
    const t = r(0, 1), n = r(5, 10), a = r(1, n - 1), b = n - a;
    if (t === 0) return Q(`${n} is ${a} and what?`, b, `${a} + ${b} = ${n}, so ${n} is ${a} and ${b}.`, "", [a, b + 1, b - 1]);
    return Q(`You have ${n} apples. You give ${a} away. How many are left?`, b, `${n} − ${a} = ${b}. Also, ${n} is ${a} and ${b}.`, "", [b + 1, b - 1, n]);
  },
  count100() {
    const t = r(0, 3), pl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
    if (t === 0) { const n = r(10, 89); return Q(`What is 10 more than ${n}?`, n + 10, `Adding 10 raises the tens digit by 1: ${n} + 10 = ${n + 10}.`, "", [n + 1, n + 100, n - 10]); }
    if (t === 1) { const T = r(1, 8), O = r(1, 9); const n = T * 10 + O, a = `${pl(T, "ten")} and ${pl(O, "one")}`; const w = [`${pl(O, "ten")} and ${pl(T, "one")}`, `${pl(T + 1, "ten")} and ${pl(O, "one")}`, `${pl(T, "ten")} and ${pl(O + 1, "one")}`, `${pl(T + 2, "ten")} and ${pl(O, "one")}`].filter(s => s !== a).slice(0, 3); return { q: `${n} is made of how many tens and ones?`, a, w, x: `${n}: the tens digit is ${T} and the ones digit is ${O}, so ${a}.` }; }
    if (t === 2) { const n = r(11, 99); return Q(`What is 1 less than ${n}?`, n - 1, `Counting back by 1: ${n} → ${n - 1}.`, "", [n + 1, n - 10, n - 2]); }
    const a = r(10, 99); let b = r(10, 99); while (b === a || Math.floor(a / 10) === Math.floor(b / 10)) b = r(10, 99);
    return Q(`Which number is bigger, ${a} or ${b}?`, Math.max(a, b), `Compare the tens first. ${Math.max(a, b)} has more tens, so it is bigger.`, "", [Math.min(a, b), Math.max(a, b) + 10, Math.min(a, b) + 1]);
  },
  count1000() {
    const t = r(0, 3), pl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
    if (t === 0) { const n = r(100, 899); return Q(`What is 100 more than ${n}?`, n + 100, `Adding 100 raises the hundreds digit by 1: ${n} + 100 = ${n + 100}.`, "", [n + 10, n + 1000, n - 100]); }
    if (t === 1) { let H, T, O; do { H = r(1, 8); T = r(1, 8); O = r(1, 8); } while (H === T || T === O || H === O); const n = H * 100 + T * 10 + O; const f = (h, t2, o) => `${pl(h, "hundred")}, ${pl(t2, "ten")}, ${pl(o, "one")}`; const a = f(H, T, O); return { q: `${n} is made of how many hundreds, tens and ones?`, a, w: [f(T, H, O), f(H, O, T), f(H + 1, T, O)], x: `${n}: hundreds digit ${H}, tens digit ${T}, ones digit ${O}.` }; }
    if (t === 2) { const n = r(1, 9) * 100 + r(1, 9) * 10 + r(1, 9); return Q(`What is 10 less than ${n}?`, n - 10, `Taking away 10 lowers the tens digit by 1: ${n} − 10 = ${n - 10}.`, "", [n - 1, n - 100, n + 10]); }
    const a = r(101, 999); let b = r(101, 999); while (b === a || Math.floor(a / 100) === Math.floor(b / 100)) b = r(101, 999);
    return Q(`Which number is bigger, ${a} or ${b}?`, Math.max(a, b), `Compare the hundreds first. ${Math.max(a, b)} has more hundreds, so it is bigger.`, "", [Math.min(a, b), Math.max(a, b) + 100, Math.min(a, b) + 10]);
  },
  count10000() {
    const t = r(0, 3), cm = n => n.toLocaleString("en-US");
    if (t === 0) { const n = r(1000, 8999); return { q: `What is 1,000 more than ${cm(n)}?`, a: cm(n + 1000), w: [cm(n + 100), cm(n + 10000), cm(n - 1000)], x: `Adding 1,000 raises the thousands digit by 1: ${cm(n)} + 1,000 = ${cm(n + 1000)}.` }; }
    if (t === 1) { const n = r(1000, 9999), th = Math.floor(n / 1000); return Q(`How many thousands are in ${cm(n)}? (Look at the thousands digit.)`, th, `The thousands digit of ${cm(n)} is ${th}.`, "", [Math.floor(n / 100) % 10, n % 10, th + 1]); }
    if (t === 2) { const n = r(1, 9) * 1000 + r(1, 9) * 100 + r(1, 9) * 10 + r(1, 9); return { q: `What is 100 less than ${cm(n)}?`, a: cm(n - 100), w: [cm(n - 10), cm(n - 1000), cm(n + 100)], x: `Taking away 100 lowers the hundreds digit by 1: ${cm(n)} − 100 = ${cm(n - 100)}.` }; }
    const a = r(1001, 9999); let b = r(1001, 9999); while (b === a || Math.floor(a / 1000) === Math.floor(b / 1000)) b = r(1001, 9999);
    const big = Math.max(a, b), small = Math.min(a, b);
    return { q: `Which number is bigger, ${cm(a)} or ${cm(b)}?`, a: cm(big), w: [cm(small), cm(big + 1000), cm(small + 1)], x: `Compare the thousands first. ${cm(big)} has more thousands, so it is bigger.` };
  },
  capacity() {
    const t = r(0, 3);
    if (t === 0) { const n = r(2, 9); return Q(`How many dL are in ${n} L?`, n * 10, `1 L = 10 dL, so ${n} L = ${n * 10} dL.`, " dL", [n, n * 100, n + 10]); }
    if (t === 1) { const n = r(2, 9); return Q(`How many mL are in ${n} L?`, n * 1000, `1 L = 1000 mL, so ${n} L = ${n * 1000} mL.`, " mL", [n * 100, n * 10, n]); }
    if (t === 2) { const n = r(2, 9); return Q(`How many mL are in ${n} dL?`, n * 100, `1 dL = 100 mL, so ${n} dL = ${n * 100} mL.`, " mL", [n * 10, n * 1000, n]); }
    const L = r(1, 5), d = r(1, 9); return Q(`${L} L ${d} dL = how many dL?`, L * 10 + d, `${L} L = ${L * 10} dL, and ${L * 10} + ${d} = ${L * 10 + d} dL.`, " dL", [L + d, L * 100 + d, L * 10 + d + 10]);
  },
  timeUnits() {
    const t = r(0, 3);
    if (t === 0) { const h = r(2, 5); return Q(`How many minutes are in ${h} hours?`, h * 60, `1 hour = 60 minutes, so ${h} hours = ${h} × 60 = ${h * 60} minutes.`, " minutes", [h * 10, h * 100, h + 60]); }
    if (t === 1) { const d = r(2, 5); return Q(`How many hours are in ${d} days?`, d * 24, `1 day = 24 hours, so ${d} days = ${d} × 24 = ${d * 24} hours.`, " hours", [d * 12, d * 20, d + 24]); }
    if (t === 2) { const h = r(1, 8), m = pick([0, 15, 30, 45]), add = r(1, 3); const f = (h, m) => `${h}:${pad(m)}`; return { q: `What time is ${add} hour${add > 1 ? "s" : ""} after ${f(h, m)}?`, a: f(h + add, m), w: [f(h + add + 1, m), f(h + add - 1, m), f(h + add, m === 30 ? 0 : 30)], x: `Add ${add} to the hour: ${f(h, m)} → ${f(h + add, m)}.` }; }
    const h = r(1, 9), m1 = pick([0, 10, 15, 20]), d = pick([20, 25, 30, 35]); return Q(`A movie starts at ${h}:${pad(m1)} and ends at ${h}:${pad(m1 + d)}. How many minutes long is it?`, d, `From ${h}:${pad(m1)} to ${h}:${pad(m1 + d)} is ${d} minutes.`, " minutes", [d + 10, d - 10, 60 - d]);
  },
  kmUnits() {
    const t = r(0, 2);
    if (t === 0) { const n = r(2, 9); return Q(`How many meters are in ${n} km?`, n * 1000, `1 km = 1000 m, so ${n} km = ${n * 1000} m.`, " m", [n * 100, n * 10, n]); }
    if (t === 1) { const n = r(2, 9); return Q(`${n * 1000} m = how many km?`, n, `1000 m = 1 km, so ${n * 1000} m = ${n} km.`, " km", [n * 10, n * 100, n * 1000]); }
    const k = r(1, 6), m = r(1, 9) * 100; return Q(`${k} km ${m} m = how many meters?`, k * 1000 + m, `${k} km = ${k * 1000} m, and ${k * 1000} + ${m} = ${k * 1000 + m} m.`, " m", [k * 100 + m, k + m, k * 1000 + m + 100]);
  },
  weightUnits() {
    const t = r(0, 3);
    if (t === 0) { const n = r(2, 9); return Q(`How many grams are in ${n} kg?`, n * 1000, `1 kg = 1000 g, so ${n} kg = ${n * 1000} g.`, " g", [n * 100, n * 10, n]); }
    if (t === 1) { const n = r(2, 9); return Q(`How many kilograms are in ${n} t (tons)?`, n * 1000, `1 t = 1000 kg, so ${n} t = ${n * 1000} kg.`, " kg", [n * 100, n * 10, n]); }
    if (t === 2) { const k = r(1, 5), g = r(1, 9) * 100; return Q(`${k} kg ${g} g = how many grams?`, k * 1000 + g, `${k} kg = ${k * 1000} g, and ${k * 1000} + ${g} = ${k * 1000 + g} g.`, " g", [k * 100 + g, k + g, k * 1000 + g + 100]); }
    const n = r(2, 9); return Q(`${n * 1000} g = how many kg?`, n, `1000 g = 1 kg, so ${n * 1000} g = ${n} kg.`, " kg", [n * 10, n * 100, n * 1000]);
  },
  bignumMan() {
    const t = r(0, 3), cm = n => n.toLocaleString("en-US");
    if (t === 0) { const n = r(2, 99); return { q: `Write ${n} ten-thousands (${n}万) in digits.`, a: cm(n * 10000), w: [cm(n * 1000), cm(n * 100000), cm(n * 100)], x: `1万 = 10,000, so ${n}万 = ${cm(n * 10000)}.` }; }
    if (t === 1) { const n = r(1000, 99999); return { q: `What is ${cm(n)} × 10?`, a: cm(n * 10), w: [cm(n * 100), cm(n), cm(n + 10)], x: `Multiplying by 10 moves every digit one place up: ${cm(n)} × 10 = ${cm(n * 10)}.` }; }
    if (t === 2) { const d = [1, 2, 3, 4, 5, 6, 7, 8, 9], n = pick(d) * 10000 + pick(d) * 1000 + pick(d) * 100 + pick(d) * 10 + pick(d), pos = r(0, 4), name = ["ten-thousands", "thousands", "hundreds", "tens", "ones"][pos], digit = +String(n)[pos]; const w = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => x !== digit)).slice(0, 3).map(String); return { q: `What digit is in the ${name} place of ${cm(n)}?`, a: String(digit), w, x: `Reading ${cm(n)} from the left: the digits are in the ten-thousands, thousands, hundreds, tens and ones places. The ${name} digit is ${digit}.` }; }
    const a = r(10000, 99999); let b = r(10000, 99999); while (b === a || Math.floor(a / 10000) === Math.floor(b / 10000)) b = r(10000, 99999);
    const big = Math.max(a, b), small = Math.min(a, b);
    return { q: `Which number is bigger, ${cm(a)} or ${cm(b)}?`, a: cm(big), w: [cm(small), cm(big + 10000), cm(small + 1)], x: `Compare the ten-thousands digit first. ${cm(big)} has the bigger digit, so it is bigger.` };
  },
  bignumOku() {
    const t = r(0, 2), cm = n => n.toLocaleString("en-US");
    if (t === 0) { const n = r(2, 99); return { q: `Write ${n}億 (${n} hundred-millions) in digits.`, a: cm(n * 100000000), w: [cm(n * 10000000), cm(n * 1000000000), cm(n * 10000)], x: `1億 = 100,000,000, so ${n}億 = ${cm(n * 100000000)}.` }; }
    if (t === 1) { const n = r(2, 99); return { q: `Write ${n}兆 (${n} trillion) in digits.`, a: cm(n * 1e12), w: [cm(n * 1e11), cm(n * 1e13), cm(n * 1e8)], x: `1兆 = 1,000,000,000,000 (1 followed by 12 zeros), so ${n}兆 = ${cm(n * 1e12)}.` }; }
    return { q: "How many 万 (ten-thousands) make 1億 (100,000,000)?", a: "10,000", w: ["1,000", "100,000", "100"], x: "1億 = 100,000,000 = 10,000 × 10,000, so 10,000 万 make 1億." };
  },
  fracMixed() {
    const t = r(0, 2), d = r(2, 9);
    if (t === 0) { const ks = Array.from({ length: d - 1 }, (_, i) => i + 1).filter(k => gcd(k, d) === 1), k = pick(ks), w = r(1, 4), n = w * d + k, a = `${w} ${k}/${d}`; const k2 = ks.find(v => v !== k); const w2 = [`${w + 1} ${k}/${d}`, k2 ? `${w} ${k2}/${d}` : null, `${w + 2} ${k}/${d}`, `${w + 3} ${k}/${d}`].filter(s => s && s !== a).slice(0, 3); return { q: `Write ${n}/${d} as a mixed number.`, a, w: w2, x: `${n} ÷ ${d} = ${w} remainder ${k}, so ${n}/${d} = ${w} ${k}/${d}.` }; }
    if (t === 1) { const w = r(1, 4), k = r(1, d - 1), n = w * d + k, a = `${n}/${d}`; return { q: `Write ${w} ${k}/${d} as an improper fraction.`, a, w: [...new Set([`${w * d}/${d}`, `${w + k}/${d}`, `${n + 1}/${d}`, `${n - 1}/${d}`, `${n + d}/${d}`])].filter(s => s !== a).slice(0, 3), x: `${w} × ${d} + ${k} = ${n}, so ${w} ${k}/${d} = ${n}/${d}.` }; }
    const n = d * r(1, 3) + r(1, d - 1), m = n + r(1, 3), a = `${m}/${d}`; return { q: `Which is bigger, ${n}/${d} or ${m}/${d}?`, a, w: [`${n}/${d}`, "They are the same.", "You can't tell."], x: `With the same denominator ${d}, the bigger numerator means the bigger fraction: ${m}/${d} > ${n}/${d}.` };
  },
  change() {
    const t = r(0, 2);
    if (t === 0) { const k = r(2, 9), x = r(2, 9); return Q(`Each box has ${k} pencils. When the number of boxes is x, the number of pencils is y. What is y when x = ${x}?`, k * x, `y = ${k} × x. When x = ${x}, y = ${k} × ${x} = ${k * x}.`, "", [k + x, k * x + k, k * (x - 1)]); }
    if (t === 1) { const s = r(10, 30), x = r(2, s - 3); return Q(`x + y = ${s}. When x = ${x}, what is y?`, s - x, `y = ${s} − x, so y = ${s} − ${x} = ${s - x}.`, "", [s + x, s - x + 1, x]); }
    const k = r(2, 8), x = r(5, 9); const xs = [1, 2, 3, 4]; return Q(`Table: x = ${xs.join(", ")} and y = ${xs.map(v => v * k).join(", ")}. What is y when x = ${x}?`, k * x, `y goes up by ${k} each time x goes up by 1, so y = ${k} × x = ${k * x}.`, "", [k + x, k * x - k, k * x + k]);
  },
  angleSum() {
    const t = r(0, 3);
    if (t === 0) { const a = r(30, 90), b = r(30, 180 - a - 20), c = 180 - a - b; return Q(`Two angles of a triangle are ${a}° and ${b}°. What is the third angle?`, c, `The angles of a triangle add up to 180°. 180 − ${a} − ${b} = ${c}.`, "°", [360 - a - b, 180 - a, c + 10]); }
    if (t === 1) { const a = r(60, 120), b = r(60, 120), c = r(60, 120), d = 360 - a - b - c; if (d < 20 || d > 160) return GEN.angleSum(); return Q(`Three angles of a quadrilateral are ${a}°, ${b}° and ${c}°. What is the fourth angle?`, d, `The angles of a quadrilateral add up to 360°. 360 − ${a} − ${b} − ${c} = ${d}.`, "°", [540 - a - b - c, d + 10, d - 10]); }
    if (t === 2) { const n = pick([5, 6, 7, 8]), name = { 5: "pentagon", 6: "hexagon", 7: "heptagon", 8: "octagon" }[n]; return Q(`What is the sum of the interior angles of a ${name} (${n} sides)?`, (n - 2) * 180, `Split it into ${n - 2} triangles from one corner: ${n - 2} × 180° = ${(n - 2) * 180}°.`, "°", [n * 180, (n - 1) * 180, (n - 3) * 180]); }
    const n = pick([3, 4, 6]), name = { 3: "equilateral triangle", 4: "square", 6: "regular hexagon" }[n]; const ans = (n - 2) * 180 / n; return Q(`What is each interior angle of ${n === 3 ? "an" : "a"} ${name}?`, ans, `The sum is ${(n - 2) * 180}°, shared equally by ${n} angles: ${(n - 2) * 180} ÷ ${n} = ${ans}°.`, "°", [180 / n, 360 / n, ans + 30]);
  },
  proportion() {
    const t = r(0, 2);
    if (t === 0) { const k = r(2, 9), x1 = r(2, 5), x2 = r(6, 12); return Q(`y is proportional to x. When x = ${x1}, y = ${k * x1}. What is y when x = ${x2}?`, k * x2, `y ÷ x is always ${k}, so y = ${k} × ${x2} = ${k * x2}.`, "", [k + x2, k * x2 + k, x2 * x1]); }
    if (t === 1) { const p = pick([12, 24, 36, 48, 60, 72]), ds = [2, 3, 4, 6, 12].filter(d => p % d === 0), x1 = pick(ds), x2 = pick(ds.filter(d => d !== x1)); return Q(`y is inversely proportional to x. When x = ${x1}, y = ${p / x1}. What is y when x = ${x2}?`, p / x2, `x × y is always ${x1} × ${p / x1} = ${p}, so y = ${p} ÷ ${x2} = ${p / x2}.`, "", [p * x2, p - x2, p / x2 + 2, p / x1]); }
    const k = r(2, 9), x = r(3, 9); return Q(`A ribbon costs ${k} yen per meter. If x meters cost y yen, what is y when x = ${x}?`, k * x, `y = ${k} × x, so y = ${k} × ${x} = ${k * x} yen.`, " yen", [k + x, k * x + k, k * x - k]);
  },
  counting() {
    const t = r(0, 4);
    if (t === 0) { const n = r(3, 4); return Q(`In how many different orders can ${n} children line up in a row?`, n === 3 ? 6 : 24, n === 3 ? "3 × 2 × 1 = 6 orders." : "4 × 3 × 2 × 1 = 24 orders.", "", n === 3 ? [3, 9, 8] : [12, 16, 8]); }
    if (t === 1) { const n = r(3, 6), ans = n * (n - 1) / 2; return Q(`${n} teams play one game against every other team. How many games are there?`, ans, `Each team plays ${n - 1} others: ${n} × ${n - 1} = ${n * (n - 1)}, but each game is counted twice. ${n * (n - 1)} ÷ 2 = ${ans}.`, " games", [n * (n - 1), n, ans + 1]); }
    if (t === 2) { const a = r(2, 4), b = r(2, 4); return Q(`You have ${a} shirts and ${b} pants. How many different outfits (one shirt and one pants) can you make?`, a * b, `${a} × ${b} = ${a * b} outfits.`, " outfits", [a + b, a * b + 1, a * b - 1]); }
    if (t === 3) return Q("You toss a coin 2 times. How many different results (heads or tails in order) are there?", 4, "HH, HT, TH, TT: 4 results.", "", [2, 3, 6]);
    const n = r(3, 5), ans = n * (n - 1); return Q(`From ${n} children, a leader and a helper are chosen (different people). In how many ways?`, ans, `Leader: ${n} choices. Helper: ${n - 1} choices. ${n} × ${n - 1} = ${ans}.`, " ways", [n * (n - 1) / 2, n + n - 1, ans + n]);
  },
  letter() {
    const t = r(0, 1), x = r(2, 9), a = r(2, 9), b = r(1, 9);
    if (t === 0) return Q(`When x = ${x}, what is the value of ${a}x + ${b}?`, a * x + b, `${a} × ${x} + ${b} = ${a * x} + ${b} = ${a * x + b}.`, "", [a + x + b, a * (x + b)]);
    return Q(`A pencil costs ${a} yen. What is the price of x pencils? When x = ${x}, what is the price?`, a * x, `Price = ${a} × x. When x = ${x}, ${a} × ${x} = ${a * x} yen.`, " yen", [a + x, a * x + a]);
  },
  volume2() {
    const t = r(0, 2), h = r(2, 10);
    if (t === 0) { const b = r(2, 9), c = r(2, 9); return Q(`A prism has a rectangular base of ${b} cm × ${c} cm. Its height is ${h} cm. What is its volume?`, b * c * h, `Base area × height = ${b} × ${c} × ${h} = ${b * c * h} cm³.`, " cm³", [b * c + h, b * c * h / 2]); }
    if (t === 1) { const A = r(4, 30), vol = A * h; return Q(`A prism has a base area of ${A} cm² and a height of ${h} cm. What is its volume?`, vol, `Base area × height = ${A} × ${h} = ${vol} cm³.`, " cm³", [A + h, vol * 2]); }
    const rad = r(2, 6), v = 314 * rad * rad * h / 100; return Q(`A cylinder has a radius of ${rad} cm and a height of ${h} cm. What is its volume? (π = 3.14)`, v, `Base area = 3.14 × ${rad} × ${rad} = ${num(314 * rad * rad / 100)} cm². Volume = ${num(314 * rad * rad / 100)} × ${h} = ${num(v)} cm³.`, " cm³", [314 * rad * h / 100, 314 * rad * 2 * rad * 2 * h / 100]);
  },
  volume() {
    if (Math.random() < .3) { const a = r(2, 10); return Q(`A cube has edges of ${a} cm. What is its volume?`, a ** 3, `${a} × ${a} × ${a} = ${a ** 3} cm³.`, " cm³", [a * a, a * 12]); }
    const l = r(2, 12), w = r(2, 10), h = r(2, 10); return Q(`A box is ${l} cm × ${w} cm × ${h} cm. What is its volume?`, l * w * h, `Length × width × height = ${l} × ${w} × ${h} = ${l * w * h} cm³.`, " cm³", [l + w + h, l * w]);
  },  jhPos() {
    const t = r(0, 5), nz = () => { let v = 0; while (!v) v = r(-9, 9); return v; }, p = n => n < 0 ? `(${n})` : `${n}`;
    if (t === 0) { const a = nz(), b = nz(); return QS(`Calculate: ${p(a)} + ${p(b)}`, a + b, [a - b, -(a + b), Math.abs(a) + Math.abs(b), b - a], `Same signs: add the absolute values and keep the sign. Different signs: subtract the smaller absolute value from the larger and keep the sign of the larger. ${p(a)} + ${p(b)} = ${a + b}.`); }
    if (t === 1) { const a = nz(), b = nz(); return QS(`Calculate: ${p(a)} - ${p(b)}`, a - b, [a + b, b - a, -(a + b), a - Math.abs(b)], `Subtracting ${p(b)} is the same as adding ${-b}. ${p(a)} + ${p(-b)} = ${a - b}.`); }
    if (t === 2) { const a = nz(), b = nz(); return QS(`Calculate: ${p(a)} × ${p(b)}`, a * b, [-(a * b), a + b, a - b, a * b + 1], `Same signs give a positive product; different signs give a negative product. |${a}| × |${b}| = ${Math.abs(a * b)}, so the answer is ${a * b}.`); }
    if (t === 3) { let b = nz(), k = nz(); if (Math.abs(b) < 2) b = 3; return QS(`Calculate: ${p(b * k)} ÷ ${p(b)}`, k, [-k, b * k, b + k, k + 1], `Divide the absolute values, then decide the sign: ${b * k} ÷ ${b} gives ${k}.`); }
    if (t === 4) { const n = r(2, 9); return r(0, 1) ? QS(`Calculate: (-${n})²`, n * n, [-n * n, -2 * n, 2 * n], `(-${n})² = (-${n}) × (-${n}) = ${n * n}. The minus sign is inside the brackets, so it is also squared.`) : QS(`Calculate: -${n}²`, -n * n, [n * n, -2 * n, 2 * n], `-${n}² means -(${n} × ${n}) = -${n * n}. The square applies only to ${n}.`); }
    const set = new Set(); while (set.size < 4) set.add(r(-12, 12)); let arr = [...set]; const abs = arr.map(Math.abs); if (new Set(abs).size < 4) return GEN.jhPos();
    const big = arr.reduce((m, v) => Math.abs(v) > Math.abs(m) ? v : m);
    return QS(`Which number is farthest from 0 on the number line: ${arr.join(", ")}?`, big, arr.filter(v => v !== big), `The distance from 0 is the absolute value. |${big}| = ${Math.abs(big)} is the largest.`);
  },
  jhLetter() {
    const t = r(0, 3), nz = () => { let v = 0; while (!v) v = r(-6, 6); return v; };
    if (t === 0) { const x = nz(), a = r(2, 6), b = nz(); const v = a * x + b; return QS(`Find the value of ${pf([[a, "x"], [b, ""]])} when x = ${x}.`, v, [a * x - b, a + x + b, a * (x + b), -v], `Substitute x = ${x}: ${a} × (${x}) + (${b}) = ${v}.`); }
    if (t === 1) { const a = r(2, 6), b = nz(), x = nz(), y = nz(); const v = a * x + b * y; return QS(`Find the value of ${pf([[a, "a"], [b, "b"]])} when a = ${x} and b = ${y}.`, v, [a * x - b * y, a * y + b * x, a + x + b + y, -v], `Substitute: ${a} × (${x}) + (${b}) × (${y}) = ${a * x} + (${b * y}) = ${v}.`); }
    if (t === 2) { let a = nz(), b = nz(), c = nz(); if (a + b === 0) b = a; const s = a + b; return QS(`Simplify: ${pf([[a, "x"], [b, "x"], [c, ""]])}`, pf([[s, "x"], [c, ""]]), [pf([[s, "x²"], [c, ""]]), pf([[a * b, "x"], [c, ""]]), pf([[s + c, "x"]]), pf([[a - b, "x"], [c, ""]])], `Like terms have the same letter part. Add the coefficients: ${a} + (${b}) = ${s}. The constant ${c} stays separate.`); }
    const n = r(2, 9); return QS(`Tom buys ${n} pencils at x dollars each and one eraser at y dollars. Which expression gives the total cost in dollars?`, `${n}x + y`, [`${n}(x + y)`, `${n} + x + y`, `x + ${n}y`], `${n} pencils cost ${n} × x = ${n}x dollars. Add the eraser, y dollars: ${n}x + y.`);
  },
  jhEq1() {
    const t = r(0, 3); let x0 = 0; while (!x0) x0 = r(-7, 9);
    const wr = (cs) => cs.map(v => `x = ${v}`);
    if (t === 0) { const a = r(2, 7), b = r(1, 9) * (r(0, 1) ? 1 : -1), d = a * x0 + b; return QS(`Solve: ${pf([[a, "x"], [b, ""]])} = ${d}`, `x = ${x0}`, wr([-x0, x0 + 1, x0 - 1, d + b, d - b]), `Move ${b} to the other side: ${a}x = ${d} - (${b}) = ${a * x0}. Divide both sides by ${a}: x = ${x0}.`); }
    if (t === 1) { let a = r(2, 8), c = r(1, 7); while (Math.abs(a - c) < 2) { a = r(2, 8); c = r(1, 7); } const b = r(-9, 9), d = (a - c) * x0 + b; return QS(`Solve: ${pf([[a, "x"], [b, ""]])} = ${pf([[c, "x"], [d, ""]])}`, `x = ${x0}`, wr([-x0, x0 + 1, x0 - 1, x0 * 2]), `Collect x terms on the left and numbers on the right: ${a - c}x = ${d - b}. Divide both sides by ${a - c}: x = ${x0}.`); }
    if (t === 2) { const a = r(2, 5), b = r(1, 5) * (r(0, 1) ? 1 : -1), res = a * (x0 + b); return QS(`Solve: ${a}(x ${b < 0 ? "-" : "+"} ${Math.abs(b) || 0}) = ${res}`, `x = ${x0}`, wr([-x0, res / a + b, x0 + 1, res - b]), `Divide both sides by ${a}: x ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${x0 + b}. So x = ${x0}.`); }
    const k = r(2, 6), m = r(1, 8) * (r(0, 1) ? 1 : -1), b = r(1, 6) * (r(0, 1) ? 1 : -1), d = m + b; return QS(`Solve: x/${k} ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${d}`, `x = ${k * m}`, wr([m, -k * m, k * m + k, k * d]), `Move ${b} to the right: x/${k} = ${m}. Multiply both sides by ${k}: x = ${k * m}.`);
  },
  jhProp() {
    const t = r(0, 4);
    if (t === 0) { const a = r(2, 9) * (r(0, 3) ? 1 : -1), x = r(2, 8); return QS(`y is proportional to x, and y = ${a}x. What is y when x = ${x}?`, a * x, [a + x, a * x + 1, -a * x, a * x - 1], `y = ${a} × ${x} = ${a * x}.`); }
    if (t === 1) { const a = r(2, 8), p = r(2, 6); let s = r(2, 9); if (s === p) s++; return QS(`y is proportional to x. When x = ${p}, y = ${a * p}. What is y when x = ${s}?`, a * s, [a * p + s - p, a * p * s, p * s, a + s], `The ratio y/x is constant: ${a * p}/${p} = ${a}. So y = ${a} × ${s} = ${a * s}.`); }
    if (t === 2) { const p = r(2, 6), q = r(2, 8), A = p * q, divs = [1, 2, 3, 4, 6, 8, 9, 12, 18, 24].filter(d => A % d === 0 && d !== p); const s = pick(divs); return QS(`y is inversely proportional to x. When x = ${p}, y = ${q}. What is y when x = ${s}?`, A / s, [q * s, q + s - p, A * s, q - s + p], `The product xy is constant: ${p} × ${q} = ${A}. So y = ${A} ÷ ${s} = ${A / s}.`); }
    if (t === 3) { const a = r(2, 7), p = r(2, 6); return QS(`The point (${p}, ${a * p}) is on the graph of a proportion y = ax. What is a?`, a, [a * p, p, a + p, -a], `a = y ÷ x = ${a * p} ÷ ${p} = ${a}.`); }
    const a = r(2, 9); return QS(`Which equation shows that y is inversely proportional to x?`, `y = ${a}/x`, [`y = ${a}x`, `y = x + ${a}`, `y = x/${a}`], `In an inverse proportion, xy is a constant, so y = (constant)/x = ${a}/x.`);
  },
  jhExpr() {
    const t = r(0, 3), nz = () => { let v = 0; while (!v) v = r(-6, 6); return v; };
    const a = nz(), b = nz(); let c = nz(), d = nz();
    if (t === 0) { if (a + c === 0) c = a; if (b + d === 0) d = b; const e = pf([[a, "x"], [b, "y"]]), f = pf([[c, "x"], [d, "y"]]); return QS(`Calculate: (${e}) + (${f})`, pf([[a + c, "x"], [b + d, "y"]]), [pf([[a - c, "x"], [b - d, "y"]]), pf([[a + c, "x"], [b - d, "y"]]), pf([[a * c, "x²"], [b * d, "y²"]]), pf([[a + c + b + d, "x"]])], `Add like terms: x: ${a} + (${c}) = ${a + c}; y: ${b} + (${d}) = ${b + d}.`); }
    if (t === 1) { if (a === c) c = a + 1 || 2; if (b === d) d = b + 1 || 2; const e = pf([[a, "x"], [b, "y"]]), f = pf([[c, "x"], [d, "y"]]); return QS(`Calculate: (${e}) - (${f})`, pf([[a - c, "x"], [b - d, "y"]]), [pf([[a - c, "x"], [b + d, "y"]]), pf([[a + c, "x"], [b - d, "y"]]), pf([[a + c, "x"], [b + d, "y"]]), pf([[c - a, "x"], [d - b, "y"]])], `Subtracting changes every sign in the second bracket: x: ${a} - (${c}) = ${a - c}; y: ${b} - (${d}) = ${b - d}.`); }
    if (t === 2) { const p = nz(), q = nz(); return QS(`Calculate: (${pf([[p, "x"]])}) × (${pf([[q, "x"]])})`, pf([[p * q, "x²"]]), [pf([[p * q, "x"]]), pf([[p + q, "x²"]]), pf([[p * q, "x³"]]), pf([[p + q, "x"]])], `Multiply the numbers: ${p} × (${q}) = ${p * q}. Multiply the letters: x × x = x².`); }
    const p = r(2, 5), q = nz(), s = nz(); return QS(`Expand: ${p}x(${pf([[q, "x"], [s, ""]])})`, pf([[p * q, "x²"], [p * s, "x"]]), [pf([[p * q, "x²"], [s, ""]]), pf([[p * q, "x"], [p * s, "x"]]), pf([[p * q, "x²"], [p + s, "x"]]), pf([[p * q, "x²"], [-p * s, "x"]])], `Multiply ${p}x by each term: ${p}x × (${q}x) = ${p * q}x² and ${p}x × (${s}) = ${p * s}x.`);
  },
  jhSim() {
    const t = r(0, 2);
    if (t === 2) { let x0 = r(4, 12), y0 = r(1, 9); if (x0 <= y0) x0 = y0 + r(1, 4); const S1 = x0 + y0, D = x0 - y0; return QS(`The sum of two numbers is ${S1} and their difference is ${D}. What is the larger number?`, x0, [y0, S1, D, x0 + 1, x0 - 1], `Let the numbers be x and y: x + y = ${S1}, x - y = ${D}. Adding gives 2x = ${S1 + D}, so x = ${x0}.`); }
    let x0 = r(1, 6), y0 = r(-3, 6), a1, b1, a2, b2, tries = 0;
    do { a1 = r(1, 4); b1 = r(1, 4) * (r(0, 1) ? 1 : -1); a2 = r(1, 4); b2 = r(1, 4) * (r(0, 1) ? 1 : -1); tries++; } while ((a1 * b2 - a2 * b1 === 0 || (a1 === a2 && b1 === b2)) && tries < 50);
    if (a1 * b2 - a2 * b1 === 0) { a1 = 1; b1 = 1; a2 = 1; b2 = -1; }
    const c1 = a1 * x0 + b1 * y0, c2 = a2 * x0 + b2 * y0, e1 = `${pf([[a1, "x"], [b1, "y"]])} = ${c1}`, e2 = `${pf([[a2, "x"], [b2, "y"]])} = ${c2}`;
    const ans = `x = ${x0}, y = ${y0}`;
    if (t === 0) return QS(`Solve the simultaneous equations: ${e1} and ${e2}`, ans, [`x = ${y0}, y = ${x0}`, `x = ${-x0}, y = ${y0}`, `x = ${x0}, y = ${-y0}`, `x = ${x0 + 1}, y = ${y0}`, `x = ${x0}, y = ${y0 + 1}`], `Eliminate one letter, solve for the other, then substitute back. The solution is x = ${x0}, y = ${y0}.`);
    return QS(`What is the value of x in the solution of ${e1} and ${e2}?`, x0, [y0, -x0, x0 + 1, x0 - 1, c1], `Eliminate y, solve for x. Check: ${a1} × ${x0} + (${b1}) × ${y0} = ${c1}, and ${a2} × ${x0} + (${b2}) × ${y0} = ${c2}.`);
  },
  jhLin() {
    const t = r(0, 4); let a = 0; while (!a) a = r(-5, 5); let b = 0; while (!b) b = r(-8, 8);
    const eq = pf([[a, "x"], [b, ""]]);
    if (t === 0) { const x1 = r(-3, 3), dx = r(1, 4), x2 = x1 + dx, y1 = a * x1 + b, y2 = a * x2 + b; return QS(`A line passes through (${x1}, ${y1}) and (${x2}, ${y2}). What is its slope?`, a, [-a, a + 1, a - 1, b, dx], `Slope = change in y ÷ change in x = (${y2} - (${y1})) ÷ (${x2} - (${x1})) = ${a}.`); }
    if (t === 1) return QS(`What is the y-intercept of the line y = ${eq}?`, b, [a, -b, a + b, -a], `The y-intercept is where x = 0: y = ${b}.`);
    if (t === 2) { const x = r(-4, 5); return QS(`Find y when x = ${x} on the line y = ${eq}.`, a * x + b, [a * x - b, a + x + b, -(a * x + b), a * (x + b)], `Substitute x = ${x}: y = ${a} × (${x}) + (${b}) = ${a * x + b}.`); }
    if (t === 3) { const x1 = r(-3, 4), y1 = a * x1 + b; return QS(`A line has slope ${a} and passes through (${x1}, ${y1}). Which is its equation?`, `y = ${eq}`, [`y = ${pf([[a, "x"], [y1 + a * x1, ""]])}`, `y = ${pf([[a, "x"], [y1, ""]])}`, `y = ${pf([[-a, "x"], [b, ""]])}`, `y = ${pf([[a, "x"], [-b, ""]])}`, `y = ${pf([[a + 1, "x"], [b, ""]])}`], `Use y = ${pf([[a, "x"]])} + b. Put in (${x1}, ${y1}): ${y1} = ${a * x1} + b, so b = ${b}.`); }
    const x0 = r(-5, 5) || 2, bb = -a * x0; return QS(`Where does the line y = ${pf([[a, "x"], [bb, ""]])} cross the x-axis?`, `(${x0}, 0)`, [`(${-x0}, 0)`, `(0, ${bb})`, `(${bb}, 0)`, `(0, ${x0})`], `On the x-axis y = 0. ${pf([[a, "x"]])} ${bb < 0 ? "-" : "+"} ${Math.abs(bb)} = 0 gives x = ${x0}.`);
  },
  jhProb() {
    const t = r(0, 4);
    if (t === 0) { const opts = [["an even number", 3], ["a number greater than 4", 2], ["a multiple of 3", 2], ["a prime number", 3], ["a number less than 3", 2], ["a number greater than 1", 5], ["a number less than 6", 5]]; const [d, n] = pick(opts); return QS(`A fair die is rolled once. What is the probability of getting ${d}?`, frac(n, 6), [frac(n + 1, 6), frac(n, 12), frac(6 - n, 6), frac(1, 6), frac(n - 1, 6), frac(n, 5)].filter(s => s !== "0"), `There are 6 equally likely outcomes. ${n} of them give ${d}. Probability = ${n}/6 = ${frac(n, 6)}.`); }
    if (t === 1) { const R = r(2, 7), B = r(2, 7); return QS(`A bag has ${R} red balls and ${B} blue balls. One ball is drawn at random. What is the probability that it is red?`, frac(R, R + B), [frac(R, B), frac(B, R + B), frac(1, R + B), frac(R + 1, R + B), frac(R, R + B + 1)], `Favorable outcomes: ${R}. All outcomes: ${R} + ${B} = ${R + B}. Probability = ${R}/${R + B}.`); }
    if (t === 2) { const opts = [["two heads", "1/4"], ["exactly one head", "1/2"], ["at least one head", "3/4"], ["no heads", "1/4"]]; const [d, a] = pick(opts); return QS(`Two fair coins are tossed. What is the probability of getting ${d}?`, a, ["1/4", "1/2", "3/4", "1/3", "2/3", "1/8"], `The outcomes are HH, HT, TH, TT, each equally likely. ${d}: ${a === "1/4" ? 1 : a === "1/2" ? 2 : 3} of the 4 outcomes.`); }
    if (t === 3) { let s = r(2, 12); if (s === 7) s = 8; const n = 6 - Math.abs(s - 7); return QS(`Two fair dice are rolled. What is the probability that the sum is ${s}?`, frac(n, 36), [frac(n + 1, 36), frac(n, 11), frac(1, 11), frac(n, 12), frac(n - 1, 36)].filter(v => v !== "0"), `There are 6 × 6 = 36 equally likely outcomes. ${n} outcomes give a sum of ${s}. Probability = ${n}/36 = ${frac(n, 36)}.`); }
    const p = r(1, 17) * 5; return QS(`The probability of rain tomorrow is ${p}%. What is the probability that it does NOT rain?`, `${100 - p}%`, [`${p}%`, `${Math.max(100 - p - 10, 0)}%`, `${Math.min(100 - p + 10, 99)}%`, `${100 - p}`, `${p / 100}`], `Probabilities of an event and its opposite add up to 100%. 100% - ${p}% = ${100 - p}%.`);
  },
  jhPoly() {
    const t = r(0, 4), nz = () => { let v = 0; while (!v) v = r(-9, 9); return v; };
    const fc = (a, b) => { const [m, n] = a <= b ? [a, b] : [b, a]; const f = k => k > 0 ? `x + ${k}` : `x - ${-k}`; return `(${f(m)})(${f(n)})`; };
    let a = nz(), b = nz(); while (t === 1 && a === b) b = nz();
    if (t === 0) return QS(`Expand: (x ${a < 0 ? "-" : "+"} ${Math.abs(a)})(x ${b < 0 ? "-" : "+"} ${Math.abs(b)})`, pf([[1, "x²"], [a + b, "x"], [a * b, ""]]), [pf([[1, "x²"], [a * b, "x"], [a + b, ""]]), pf([[1, "x²"], [a + b, "x"], [-a * b, ""]]), pf([[1, "x²"], [a + b, "x"], [a + b, ""]]), pf([[1, "x²"], [a - b, "x"], [a * b, ""]])], `Multiply each pair of terms: x² + ((${a}) + (${b}))x + (${a}) × (${b}) = ${pf([[1, "x²"], [a + b, "x"], [a * b, ""]])}.`);
    if (t === 1) return QS(`Factor: ${pf([[1, "x²"], [a + b, "x"], [a * b, ""]])}`, fc(a, b), [fc(-a, -b), fc(a, -b), fc(-a, b), fc(a + 2, b)], `Find two numbers whose sum is ${a + b} and whose product is ${a * b}: ${a} and ${b}.`);
    if (t === 2) return QS(`Expand: (x ${a < 0 ? "-" : "+"} ${Math.abs(a)})²`, pf([[1, "x²"], [2 * a, "x"], [a * a, ""]]), [pf([[1, "x²"], [a * a, ""]]), pf([[1, "x²"], [a, "x"], [a * a, ""]]), pf([[1, "x²"], [2 * a, "x"], [-a * a, ""]]), pf([[1, "x²"], [2 * a, "x"], [2 * a, ""]])], `(x + a)² = x² + 2ax + a². Here a = ${a}.`);
    if (t === 3) { const n = r(2, 9); return QS(`Factor: x² - ${n * n}`, `(x + ${n})(x - ${n})`, [`(x - ${n})²`, `(x + ${n})²`, `x(x - ${n})`], `x² - n² = (x + n)(x - n). Here n = ${n}.`); }
    const g = r(2, 5); let p = r(1, 4), q = r(1, 6); while (gcd(p, q) > 1) { p = r(1, 4); q = r(1, 6); } return QS(`Factor completely: ${pf([[g * p, "x²"], [g * q, "x"]])}`, `${g}x(${pf([[p, "x"], [q, ""]])})`, [`${g}x(${pf([[p, "x"], [-q, ""]])})`, `${g}x(${pf([[q, "x"], [p, ""]])})`, `${g}(${pf([[p, "x"], [q, ""]])})`, `x(${pf([[g * p, "x"], [g * q, ""]])})`].filter(s => s !== `${g}x(${pf([[p, "x"], [q, ""]])})`), `Both terms share ${g}x. Take it out: ${g}x(${pf([[p, "x"], [q, ""]])}).`);
  },
  jhRoot() {
    const t = r(0, 4);
    if (t === 0) { const a = r(2, 6), b = pick([2, 3, 5, 6, 7]); return QS(`Simplify: √${a * a * b}`, `${a}√${b}`, [`${b}√${a}`, `${a * a}√${b}`, `${a}√${a * b}`, `${a + b}√${b}`], `${a * a * b} = ${a * a} × ${b}, so √${a * a * b} = √${a * a} × √${b} = ${a}√${b}.`); }
    if (t === 1) { const n = r(2, 13); return QS(`Solve: x² = ${n * n}`, `x = ±${n}`, [`x = ${n}`, `x = -${n}`, `x = ±${n * n}`, `x = ±${n * n / 2 | 0}`], `Both ${n} and -${n} give ${n * n} when squared, so x = ±${n}.`); }
    if (t === 2) { const n = r(3, 10), N = n * n + r(1, 2 * n), v = Math.round(Math.sqrt(N)); return QS(`Which integer is closest to √${N}?`, v, [v + 1, v - 1, v + 2, Math.floor(N / 2)], `${n * n} ≤ ${N} < ${(n + 1) ** 2}, and √${N} ≈ ${Math.sqrt(N).toFixed(2)}, which is closest to ${v}.`); }
    if (t === 3) { const a = pick([2, 3, 5, 6, 7]), c = r(2, 4); return QS(`Calculate: √${a} × √${a * c * c}`, a * c, [a + a * c * c, a * a * c * c, a * c * c, a * c + 1], `√${a} × √${a * c * c} = √${a * a * c * c} = ${a * c}.`); }
    const q = pick([2, 3, 5, 7]), m = r(2, 5), p = q * m; return QS(`Rationalize the denominator: ${p}/√${q}`, `${m}√${q}`, [`${p}√${q}`, `${m}`, `${q}√${m}`, `${m + 1}√${q}`], `Multiply top and bottom by √${q}: ${p}√${q}/${q} = ${m}√${q}.`);
  },
  jhQuad() {
    const t = r(0, 4); let a = 0, b = 0; while (!a || !b || Math.abs(a) === Math.abs(b)) { a = r(-8, 8); b = r(-8, 8); }
    const [m, n] = a < b ? [a, b] : [b, a], A = (u, v) => `x = ${Math.min(u, v)} or x = ${Math.max(u, v)}`;
    if (t === 0) { const f = k => k > 0 ? `x - ${k}` : `x + ${-k}`; return QS(`Solve: (${f(a)})(${f(b)}) = 0`, A(a, b), [A(-a, -b), A(a, -b), A(-a, b), A(a + 1, b)], `A product is 0 when one factor is 0: x = ${a} or x = ${b}.`); }
    if (t === 1) return QS(`Solve: ${pf([[1, "x²"], [-(a + b), "x"], [a * b, ""]])} = 0`, A(a, b), [A(-a, -b), A(a, -b), A(-a, b), A(a + 1, b)], `The roots ${a} and ${b} have sum ${a + b} and product ${a * b}, so the left side is (x - (${a}))(x - (${b})). Hence x = ${a} or x = ${b}.`);
    if (t === 2) { const A1 = r(1, 3), B = r(-6, 6), C = r(-6, 6), D = B * B - 4 * A1 * C; return QS(`What is the discriminant b² - 4ac of ${pf([[A1, "x²"], [B, "x"], [C, ""]])} = 0?`, D, [B * B + 4 * A1 * C, B * B - 2 * A1 * C, -B * B - 4 * A1 * C, B - 4 * A1 * C], `a = ${A1}, b = ${B}, c = ${C}. b² - 4ac = ${B * B} - 4 × ${A1} × (${C}) = ${D}.`); }
    const k = r(3, 12), N = k * (k + 1); return QS(`The product of two consecutive positive integers is ${N}. What is the smaller integer?`, k, [k + 1, k - 1, Math.floor(N / 2), k + 2], `Let the integers be x and x + 1: x(x + 1) = ${N}, so x² + x - ${N} = 0, (x + ${k + 1})(x - ${k}) = 0. x = ${k}.`);
  },
  jhFunc2() {
    const t = r(0, 3); let a = 0; while (!a) a = r(-4, 4);
    const ax = k => `y = ${k === 1 ? "" : k === -1 ? "-" : k}x²`;
    if (t === 0) { const x = r(-5, 5) || 3, v = a * x * x; return QS(`For y = ${pf([[a, "x²"]])}, what is y when x = ${x}?`, v, [(a * x) ** 2, -v, a * 2 * x, a + x * x], `y = ${a} × (${x})² = ${a} × ${x * x} = ${v}.`); }
    if (t === 1) { const p = r(1, 4) * (r(0, 1) ? 1 : -1), q = a * p * p; return QS(`y is proportional to the square of x. When x = ${p}, y = ${q}. Which equation is correct?`, ax(a), [ax(-a), ax(q), ax(a + 2), ax(2 * a)], `y = ax². Substitute: ${q} = a × ${p * p}, so a = ${a}.`); }
    if (t === 2) { const p = r(0, 3), q = p + r(1, 3), v = a * (p + q); return QS(`For y = ${pf([[a, "x²"]])}, what is the rate of change as x goes from ${p} to ${q}?`, v, [a * (q - p), a * p * q, a * (q * q - p * p), a * (p * p + q * q)], `Change in y: ${a * q * q} - (${a * p * p}) = ${a * (q * q - p * p)}. Change in x: ${q - p}. Rate = ${v}.`); }
    const p = r(1, 4), q = a * p * p; return QS(`The point (${p}, ${q}) is on y = ${pf([[a, "x²"]])}. Which other point is also on the graph?`, `(${-p}, ${q})`, [`(${p}, ${-q})`, `(${-p}, ${-q})`, `(${q}, ${-p})`, `(${-q}, ${p})`], `The graph is symmetric about the y-axis, since (-x)² = x². So (${-p}, ${q}) is also on it.`);
  },
  jhPythag() {
    const t = r(0, 4), tr = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]), k = tr[2] > 20 ? 1 : r(1, 3), [a, b, c] = tr.map(v => v * k);
    const isR = (x, y, z) => x * x + y * y === z * z;
    if (t === 0) return QS(`A right triangle has legs ${a} cm and ${b} cm. How long is the hypotenuse?`, `${c} cm`, [`${a + b} cm`, `${a * a + b * b} cm`, `${c + 1} cm`, `${c - 1} cm`], `c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}, so c = ${c}.`);
    if (t === 1) return QS(`A right triangle has a hypotenuse of ${c} cm and one leg of ${a} cm. How long is the other leg?`, `${b} cm`, [`${c - a} cm`, `${c + a} cm`, `${b + 1} cm`, `${c * c - a * a} cm`], `b² = ${c}² - ${a}² = ${c * c} - ${a * a} = ${b * b}, so b = ${b}.`);
    if (t === 2) { const w = [[a, b, c + 1], [a, b + 1, c], [a + 1, b + 1, c + 1], [a + 1, b, c]].filter(([x, y, z]) => !isR(x, y, z)); return QS(`Which set of side lengths forms a right triangle?`, `${a}, ${b}, ${c}`, w.map(v => v.join(", ")), `Check a² + b² = c²: ${a * a} + ${b * b} = ${c * c}. Only this set works.`); }
    if (t === 3) return QS(`A rectangle is ${a} cm wide and ${b} cm tall. How long is its diagonal?`, `${c} cm`, [`${a + b} cm`, `${a * b} cm`, `${a * a + b * b} cm`, `${c - 1} cm`], `The diagonal is the hypotenuse of a right triangle: √(${a}² + ${b}²) = √${c * c} = ${c}.`);
    const [u, v] = pick([[1, 1], [1, 2], [2, 3], [1, 3], [1, 4]]), N = u * u + v * v; return QS(`A right triangle has legs ${u} cm and ${v} cm. What is the exact length of its hypotenuse?`, `√${N} cm`, [`${u + v} cm`, `√${u + v} cm`, `${N} cm`, `√${N + 1} cm`, `${N + 1} cm`, `√${N + 3} cm`], `c² = ${u}² + ${v}² = ${N}, so c = √${N} cm.`);
  },
};

// ───────── state ─────────
const SUB = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
const UNIT = Object.fromEntries(UNITS.map(u => [u.id, u]));
let S = { view: "home", grade: 0, subject: "", quiz: null, cards: null };
// While logged in, records live under a per-user key, so logging out shows the device's own records again
const recordKey = k => { let id = null; try { id = localStorage.getItem("er-signed-in"); } catch {} return id && id !== "1" ? `${k}:${id}` : k; };
let best = store.get(recordKey("er-best"), {});
let miss = store.get(recordKey("er-miss"), []);
document.addEventListener("er:data", () => { best = store.get(recordKey("er-best"), {}); miss = store.get(recordKey("er-miss"), []); if (S.view === "home") render(); });
let hints = store.get("er-hints", true);
const QN = 10;

function questionsFor(u, n = QN) {
  if (u.gen) {
    const out = [], seen = new Set();
    for (let i = 0; i < 60 && out.length < n; i++) { const q = GEN[u.gen](); const k = q.q + q.a; if (!seen.has(k)) { seen.add(k); out.push({ ...q, u: u.id }); } }
    return out;
  }
  return shuffle(u.qs).slice(0, n).map(([q, a, w, x, id]) => ({ q, a, w, x, id, u: u.id }));
}
const fillW = q => { const w = [...new Set(q.w.filter(x => x !== q.a))]; for (let k = 2; w.length < 3; k++) { const c = /\//.test(q.a) ? q.a.replace(/\d+$/, m => +m + k) : `${k}/${k + 1}`; if (c !== q.a && !w.includes(c)) w.push(c); } return w; };
const choices = q => shuffle([q.a, ...fillW(q).slice(0, 3)]);
// A fixed-question unit's file is fetched when it is first needed (math generators need no file)
const needed = ids => Promise.all(ids.map(id => UNIT[id].gen ? UNIT[id] : window.ER_UNITS.load(id)));
async function withUnits(ids, then) {
  try { await needed(ids); S.msg = ""; then(); }
  catch (e) { console.warn(e); S.msg = "Could not load this lesson. Check your connection and try again."; render(); }
}
const pool = () => UNITS.filter(u => (!S.grade || u.g === S.grade) && (!S.subject || u.s === S.subject));
const scopeName = () => [S.subject ? SUB[S.subject].t : "", S.grade ? gradeName(S.grade) : ""].filter(Boolean).join(" · ") || "All grades";
const mixPlan = us => { const m = shuffle(us), per = Math.ceil(QN / Math.max(1, m.length)); return m.slice(0, QN).map(u => [u, per]); };
const sampleQ = () => {
  const us = pool();
  if (!us.length) return null;
  const u = UNIT[S.pending] ?? pick(us); // while one is loading, keep waiting for it rather than start another
  if (!u.gen && !u.qs) {
    if (S.pending !== u.id) { S.pending = u.id; needed([u.id]).then(() => { if (S.view === "home" && !S.sample) render(); }).catch(e => console.warn(e)); }
    return null;
  }
  S.pending = null;
  const q = questionsFor(u, 1)[0];
  return { ...q, c: choices(q) };
};

function startQuiz(title, qs, unitId) {
  S.quiz = { title, unitId, i: 0, score: 0, picked: null, wrong: [], qs: qs.map(q => ({ ...q, c: choices(q) })) };
  document.dispatchEvent(new CustomEvent("er:quizstart"));
  go("quiz");
}

// ───────── speech ─────────
function speak(t) {
  try { const u = new SpeechSynthesisUtterance(t.replace(/[「」]/g, "")); u.lang = "en-US"; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
}

// ───────── views ─────────
const line = (k, i) => HOOT_LINES[k][i % HOOT_LINES[k].length];
const costume = () => window.ER_REVIEW?.points?.costume ?? 0;
const hoot = (mood, text, burst = "") => `<div class="hootrow ${mood}">${mascot(mood, costume())}<p class="bubble">${esc(text)}</p>${burst ? `<span class="burst">${esc(burst)}</span>` : ""}</div>`;

const stars = p => p == null ? "" : `<span class="stars" aria-label="best ${p}%">${"★".repeat(p >= 90 ? 3 : p >= 70 ? 2 : p >= 40 ? 1 : 0)}${"☆".repeat(3 - (p >= 90 ? 3 : p >= 70 ? 2 : p >= 40 ? 1 : 0))}</span>`;

// today's goal, streak and XP (points.js via review.js)
function todaysGoal() {
  const p = window.ER_REVIEW?.points;
  if (!p) return "";
  const { answered, goal, done } = p.today, left = goal - answered, ja = t => hints ? ` <small>${t}</small>` : "";
  return `<div class="today goal">
    <b>Today's goal${ja("今日の目標")}</b>
    <span class="goal-left">${done ? `Goal done! 🎉${ja("達成！")}` : `${left} more question${left > 1 ? "s" : ""}${ja(`あと${left}問`)}`}</span>
    <span class="meter" role="progressbar" aria-label="Today's goal" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(answered, goal)}"><span style="width:${Math.min(answered / goal, 1) * 100}%"></span></span>
    <span class="streak">🔥 <b>${p.streak}</b> day${p.streak === 1 ? "" : "s"} in a row${ja("連続")}</span>
    <span class="xp">⭐ <b>${p.xp.toLocaleString("en-US")}</b> XP</span>
    <small>${p.restUsed ? `Rest ticket used this week.${ja("おやすみ券は今週使いました")}` : `1 rest ticket left this week.${ja("おやすみ券は今週あと1回")}`}</small>
    ${outfit(p)}
    ${badges(p)}
  </div>`;
}

// badges: unit master and subject ranks, plus Hoot's one-time celebration
const MEDAL = { bronze: "🥉", silver: "🥈", gold: "🥇" };
const isMaster = id => window.ER_REVIEW?.points?.masters.includes(id);

function outfit(p) {
  const at = p.nextCostumeAt, next = HOOT_COSTUMES[p.costume], ja = t => hints ? ` <small>${t}</small>` : "";
  return `<span class="outfit">🦉 ${next ? `${next[0]} for Hoot in <b>${(at - p.xp).toLocaleString("en-US")}</b> XP${ja(`あと${(at - p.xp).toLocaleString("en-US")} XPで${next[1]}`)}` : `Hoot has every item!${ja("衣装を全部そろえた")}`}</span>`;
}

function badges(p) {
  const ja = t => hints ? ` <small>${t}</small>` : "";
  const units = p.masters.filter(id => UNIT[id]), ranks = Object.entries(p.subjects);
  return `<details class="badges"><summary>🏅 <b>${units.length}</b> unit badge${units.length === 1 ? "" : "s"}${ranks.map(([s, r]) => ` <span title="${esc(SUB[s].t)} ${r}">${MEDAL[r]}</span>`).join("")}</summary>
    <ul>${ranks.map(([s, r]) => `<li>${MEDAL[r]} ${esc(SUB[s].t)}: ${r}</li>`).join("")}${units.map(id => `<li>🏅 ${gradeTag(UNIT[id].g)} · ${esc(UNIT[id].t)}</li>`).join("")}</ul>
    <p>Unit master: on 3 different days, answer 5 or more questions of a unit with 80% right.${ja("1つの単元を1日5問以上、8割正解する日が3日で獲得")}</p></details>`;
}

let partyTimer;
document.addEventListener("er:award", e => {
  const lines = /** @type {CustomEvent} */ (e).detail.map(a => a.type === "goal" ? "Today's goal is done!"
    : a.type === "costume" ? `Hoot got a new item: ${HOOT_COSTUMES[a.level - 1][0]}!`
    : a.type === "unit" ? `🏅 Unit master: ${UNIT[a.id]?.t ?? a.id}` : `${MEDAL[a.rank]} ${SUB[a.id].t}: ${a.rank} badge!`);
  let box = $(".party");
  if (!box) { box = document.createElement("div"); box.className = "party cheer"; box.setAttribute("role", "status"); document.body.append(box); }
  else lines.unshift(...[...box.querySelectorAll("li")].map(li => li.textContent));
  box.innerHTML = `${mascot("cheer", costume())}<ul>${lines.map(t => `<li>${esc(t)}</li>`).join("")}</ul><button class="link" data-party aria-label="Close">✕</button>`;
  clearTimeout(partyTimer);
  partyTimer = setTimeout(() => box.remove(), 8000);
});

// review.js works out what is due from the answer log: the account's, or this browser's when logged out
function todaysReview() {
  const due = window.ER_REVIEW?.due;
  if (!due) return "";
  const more = window.ER_REVIEW.memory?.items.length ? `<button class="link" data-memory>My memory →</button>` : "";
  return `<div class="today"><b>Today's review${hints ? " <small>今日の復習</small>" : ""}</b>${due.length
    ? `<button class="btn" data-review>Review ${due.length} question${due.length > 1 ? "s" : ""}</button>`
    : `<span>No reviews today. 🎉${hints ? " <small>今日の復習はありません</small>" : ""}</span>`}${more}</div>`;
}
document.addEventListener("er:review", () => { if (S.view === "home" || S.view === "memory") render(); });

// ───────── my memory (values come from memory.js via review.js) ─────────
const pct = x => `${Math.round(x * 100)}%`;
const shortDay = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;
const meter = x => `<span class="meter" aria-hidden="true"><span style="width:${x * 100}%"></span></span>`;
const CW = 360, CH = 200, CL = 40, CR = 12, CT = 12, CB = 28;

function curveChart(points) {
  const low = Math.min(80, Math.floor(Math.min(...points.map(p => p.r)) * 10) * 10) / 100;
  const last = points.length - 1, today = jstToday();
  const x = d => CL + d / last * (CW - CL - CR), y = v => CT + (1 - v) / (1 - low) * (CH - CT - CB);
  const now = points.find(p => p.date === today);
  const grid = [low, (1 + low) / 2, 1].map(v => `<line class="grid" x1="${CL}" x2="${CW - CR}" y1="${y(v)}" y2="${y(v)}"/><text x="${CL - 6}" y="${y(v) + 4}" text-anchor="end">${pct(v)}</text>`).join("");
  const ticks = [0, Math.round(last / 2), last].map(d => `<text x="${x(d)}" y="${CH - 8}" text-anchor="${d ? d === last ? "end" : "middle" : "start"}">${shortDay(points[d].date)}</text>`).join("");
  return `<svg class="curve" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Forgetting curve" data-last="${last}">${grid}${ticks}
      <line class="target" x1="${CL}" x2="${CW - CR}" y1="${y(.9)}" y2="${y(.9)}"/><text x="${CW - CR}" y="${y(.9) - 5}" text-anchor="end">review line 90%</text>
      <polyline points="${points.map(p => `${x(p.day)},${y(p.r)}`).join(" ")}"/>
      ${now ? `<circle cx="${x(now.day)}" cy="${y(now.r)}" r="5"/><text x="${x(now.day) + 8}" y="${y(now.r) - 8}">today ${pct(now.r)}</text>` : ""}
      <line class="cross" y1="${CT}" y2="${CH - CB}" hidden/>
    </svg>
    <p class="readout" aria-live="polite">Touch or point at the line to see each day.</p>
    <details><summary>Table</summary><table><tr><th>Date</th><th>Chance to remember</th></tr>${points.map(p => `<tr><td>${p.date}</td><td>${pct(p.r)}</td></tr>`).join("")}</table></details>`;
}
const jstToday = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

function memory() {
  const m = window.ER_REVIEW?.memory, ja = t => hints ? ` <small>${t}</small>` : "";
  const top = `<p><button class="btn ghost" data-home>← Units</button></p><h1>My memory${ja("記憶の様子")}</h1>`;
  if (!m?.items.length) return `<main class="wrap res">${top}<p>No records yet. Answer a quiz first!${ja("まずクイズを解いてね")}</p></main>`;
  const max = Math.max(1, ...m.forecast.map(f => f.count));
  return `<main class="wrap res mem">${top}
    <h2>Reviews coming up${ja("これからの復習の数")}</h2>
    <ol class="cols">${m.forecast.map((f, i) => `<li><b>${f.count}</b><span class="col" style="height:${f.count / max * 80}px"></span><span>${i ? shortDay(f.day) : "Today"}</span></li>`).join("")}</ol>
    <p class="ex">If you do not review in between.${ja("途中で復習しない場合。1回の復習は10問までです")}</p>
    <h2>Units${ja("単元ごとの覚えている確率")}</h2>
    <p class="ex">Average chance to remember the questions you have answered. Weakest first.</p>
    <ul class="bars">${m.units.map(u => {
      const open = S.memUnit === u.unit_id;
      return `<li><button class="bar-row" data-munit="${u.unit_id}" aria-expanded="${open}"><span>${gradeTag(UNIT[u.unit_id].g)} · ${esc(UNIT[u.unit_id].t)} <small>(${u.n})</small></span>${meter(u.r)}<b>${pct(u.r)}</b></button>${open ? `<ul class="bars items">${m.items.filter(x => x.unit_id === u.unit_id).map(x =>
        `<li><button class="bar-row" data-mitem="${esc(x.key)}" aria-expanded="${S.memItem === x.key}"><span>${esc(x.label)}</span>${meter(x.r)}<b>${pct(x.r)}</b></button>${S.memItem === x.key ? curveChart(m.curve(x.key)) : ""}</li>`).join("")}</ul>` : ""}</li>`;
    }).join("")}</ul>
  </main>`;
}

// crosshair and readout for the forgetting curve (mouse and touch)
function readCurve(e) {
  const svg = /** @type {Element} */ (e.target).closest?.(".curve"); if (!svg || !S.memItem) return;
  const box = svg.getBoundingClientRect(), last = +svg.getAttribute("data-last");
  const vx = (e.clientX - box.left) / box.width * CW;
  const day = Math.max(0, Math.min(last, Math.round((vx - CL) / (CW - CL - CR) * last)));
  const p = window.ER_REVIEW.memory.curve(S.memItem)[day], line = svg.querySelector(".cross");
  const px = String(CL + day / last * (CW - CL - CR));
  line.setAttribute("x1", px); line.setAttribute("x2", px); line.removeAttribute("hidden");
  svg.nextElementSibling.textContent = `${p.date}: ${pct(p.r)}`;
}
document.addEventListener("pointermove", readCurve);
document.addEventListener("pointerdown", readCurve);

function home() {
  const g = S.grade, us = pool();
  const done = us.filter(u => best[u.id] != null).length;
  const sample = S.sample ||= sampleQ();
  const sampleBox = !sample ? `<div class="try" id="try"><div id="tryhoot">${hoot("happy", line("hello", Math.floor(Date.now() / 60000)))}</div><p class="lbl">${us.length ? "Loading a question…" : "No units for this choice yet."}</p></div>` : "";
  const grades = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => !n || UNITS.some(u => u.g === n)).map(n => `<button class="chip${n === g ? " on" : ""}" data-grade="${n}">${n ? `${gradeName(n)}${hints ? ` <small>${gradeJa(n)}</small>` : ""}` : "All grades"}</button>`).join("");
  const subjects = [{ id: "", t: "All subjects", ja: "全科目", color: "" }, ...SUBJECTS.filter(s => UNITS.some(u => u.s === s.id))].map(s => `<button class="chip subj-chip${s.id === S.subject ? " on" : ""}" data-subject="${s.id}" aria-pressed="${s.id === S.subject}" ${s.color ? `style="--c:${s.color}"` : ""}>${esc(s.t)}${hints ? ` <small>${esc(s.ja)}</small>` : ""}</button>`).join("");
  const sections = SUBJECTS.map(s => {
    const list = us.filter(u => u.s === s.id).sort((a, b) => a.g - b.g);
    if (!list.length) return "";
    const rank = window.ER_REVIEW?.points?.subjects[s.id];
    return `<section class="subj" style="--c:${s.color}">
      <h2>${esc(s.t)}${hints ? ` <small>${esc(s.ja)}</small>` : ""}${rank ? ` <span title="${rank} badge">${MEDAL[rank]}</span>` : ""}</h2>
      <div class="units">${list.map(u => `<article class="unit">
        <div class="ut"><span class="g">${gradeTag(u.g)}</span>${u.status === "draft" ? `<span class="draft" title="Not confirmed yet. Not counted in your records.">DRAFT</span>` : u.status === "beta" ? `<span class="draft beta" title="New unit. Still being checked. Tell us if something looks wrong.">BETA</span>` : ""}<span>${isMaster(u.id) ? `<span title="Unit master" aria-label="Unit master">🏅</span> ` : ""}${stars(best[u.id])}</span></div>
        <h3>${esc(u.t)}</h3>${hints ? `<p class="ja">${esc(u.ja)}</p>` : ""}
        <div class="ub"><button class="btn" data-quiz="${u.id}">Quiz</button>${u.nw ? `<button class="btn ghost" data-cards="${u.id}">Word cards</button>` : ""}</div>
      </article>`).join("")}</div></section>`;
  }).join("");
  return `${window.ER_DRAFT ? `<p class="draftbar" role="status">Draft preview: units that are not confirmed yet are shown. Answers to draft units are not saved or counted.</p>` : ""}<header class="hero"><div class="wrap heroin">
    <div class="pitch">
      <h1>Review every elementary subject, in English</h1>
      <p>Math, Japanese, science, social studies, English and life studies for grades 1 to 6. Pick a unit, answer 10 questions, and listen to each one read aloud.</p>
      ${S.msg ? `<p role="alert"><b>${esc(S.msg)}</b></p>` : ""}
      ${todaysGoal()}
      ${todaysReview()}
      <div class="chips" aria-label="Grade">${grades}</div>
      <div class="chips" aria-label="Subject">${subjects}</div>
      <div class="meta"><b>${done}</b> of ${us.length} units tried · <button class="link" data-mix>${S.subject ? "Focus quiz" : "Mixed quiz"} · ${esc(scopeName())}</button>${miss.length ? ` · <button class="link" data-miss>Review ${miss.length} mistake${miss.length > 1 ? "s" : ""}</button>` : ""}</div>
    </div>
    ${sampleBox || (sample ? `
    <div class="try" id="try">
      <div id="tryhoot">${hoot("happy", line("hello", Math.floor(Date.now() / 60000)))}</div>
      <p class="lbl">Try one · ${esc(UNIT[sample.u].t)}</p>
      ${sample.svg ? `<div class="pic">${sample.svg}</div>` : ""}
      <p class="tq">${esc(sample.q)}</p>
      <div class="tc">${sample.c.map((c, i) => `<button class="opt sm" data-try="${i}">${esc(c)}</button>`).join("")}</div>
      <p class="tx" id="tx" hidden></p>
    </div>` : "")}
  </div></header>
  <main class="wrap">${sections || `<p class="lbl">No units for this choice yet.</p>`}</main>`;
}

function quiz() {
  const z = S.quiz, q = z.qs[z.i], u = UNIT[q.u], s = SUB[u.s], answered = z.picked != null;
  return `<div class="bar" style="--c:${s.color}"><div class="wrap barin">
      <button class="btn ghost" data-home>← Units</button>
      <div class="prog"><span style="width:${(z.i + (answered ? 1 : 0)) / z.qs.length * 100}%"></span></div>
      <b>${z.i + 1} / ${z.qs.length}</b></div></div>
    <main class="wrap qwrap" style="--c:${s.color}">
      <p class="lbl">${esc(z.title)}${hints ? ` · ${esc(s.ja)}「${esc(u.ja)}」` : ""}</p>
      ${answered ? (q.c[z.picked] === q.a ? hoot("cheer", line("cheer", z.i), "GREAT!") : hoot("oops", line("oops", z.i), "OOPS!")) : hoot("think", line("think", z.i))}
      ${q.svg ? `<div class="pic">${q.svg}</div>` : ""}
      <div class="qrow"><h1 class="q">${esc(q.q)}</h1><button class="say" data-say aria-label="Read aloud" title="Read aloud">🔊</button></div>
      <div class="opts">${q.c.map((c, i) => {
        let cls = "opt"; if (answered) { if (c === q.a) cls += " ok"; else if (i === z.picked) cls += " bad"; }
        return `<button class="${cls}" data-pick="${i}" ${answered ? "disabled" : ""}><kbd>${i + 1}</kbd>${esc(c)}</button>`;
      }).join("")}</div>
      ${answered ? `<div class="fb ${q.c[z.picked] === q.a ? "good" : "nope"}">
        <b>${q.c[z.picked] === q.a ? "Correct!" : `Not quite. The answer is: ${esc(q.a)}`}</b>
        <p>${esc(q.x || "")}</p>
        <button class="btn" data-next autofocus>${z.i + 1 < z.qs.length ? "Next question →" : "See my score"}</button></div>` : ""}
    </main>`;
}

function result() {
  const z = S.quiz, p = Math.round(z.score / z.qs.length * 100);
  const msg = p === 100 ? "Perfect score!" : p >= 70 ? "Great job!" : p >= 40 ? "Good try. Keep practicing!" : "Let's review and try again.";
  return `<main class="wrap res">
    <p class="lbl">${esc(z.title)}</p>
    ${hoot(p >= 70 ? "cheer" : p >= 40 ? "happy" : "think", msg, p === 100 ? "PERFECT!" : p >= 70 ? "YAY!" : "")}
    <p class="big">${z.score} / ${z.qs.length} <span>${stars(p)}</span></p>
    <div class="ub"><button class="btn" data-retry>Try again</button>${z.wrong.length ? `<button class="btn ghost" data-redo>Practice my ${z.wrong.length} mistake${z.wrong.length > 1 ? "s" : ""}</button>` : ""}<button class="btn ghost" data-home>Back to units</button></div>
    ${z.wrong.length ? `<h2>Check these</h2><ol class="wrongs">${z.wrong.map(q => `<li>${q.svg ? `<div class="pic sm">${q.svg}</div>` : ""}<p>${esc(q.q)}</p><p class="ans">Answer: <b>${esc(q.a)}</b></p><p class="ex">${esc(q.x || "")}</p></li>`).join("")}</ol>` : ""}
  </main>`;
}

function cards() {
  const c = S.cards, u = UNIT[c.unitId], s = SUB[u.s], [en, ja] = u.words[c.i];
  return `<div class="bar" style="--c:${s.color}"><div class="wrap barin">
      <button class="btn ghost" data-home>← Units</button>
      <div class="prog"><span style="width:${(c.i + 1) / u.words.length * 100}%"></span></div>
      <b>${c.i + 1} / ${u.words.length}</b></div></div>
    <main class="wrap qwrap" style="--c:${s.color}">
      ${hoot(c.flip ? "cheer" : "happy", line("cards", c.i))}
      <p class="lbl">Word cards · ${esc(u.t)}</p>
      <button class="card${c.flip ? " flip" : ""}" data-flip aria-label="Flip card">
        <span class="en">${esc(en)}</span>
        <span class="jp">${c.flip ? esc(ja) : "Tap to see the Japanese"}</span>
      </button>
      <div class="ub center">
        <button class="btn ghost" data-prev ${c.i ? "" : "disabled"}>← Previous</button>
        <button class="say" data-sayw aria-label="Read aloud">🔊</button>
        <button class="btn" data-nextw>${c.i + 1 < u.words.length ? "Next →" : "Start the quiz"}</button>
      </div>
    </main>`;
}

const VIEWS = { home, quiz, result, cards, memory };
function go(v) { S.msg = ""; if (S.view === "quiz" && v !== "quiz") document.dispatchEvent(new CustomEvent("er:quizend")); S.view = v; render(); scrollTo(0, 0); }
function render() {
  $("#app").innerHTML = VIEWS[S.view]();
  $("#hints").setAttribute("aria-pressed", hints);
  const f = $("[autofocus]"); if (f) f.focus({ preventScroll: true });
}

// ───────── events ─────────
function answer(i) {
  const z = S.quiz; if (z.picked != null) return;
  const q = z.qs[z.i]; z.picked = i;
  if (UNIT[q.u].status !== "draft") document.dispatchEvent(new CustomEvent("er:answer", { detail: { unitId: q.u, gen: UNIT[q.u].gen, question: q.q, id: q.id, correct: q.c[i] === q.a } }));
  if (q.c[i] === q.a) { z.score++; miss = miss.filter(m => m.q + m.a !== q.q + q.a); }
  else { z.wrong.push(q); if (UNIT[q.u].status !== "draft" && !miss.some(m => m.q + m.a === q.q + q.a)) miss.push({ q: q.q, a: q.a, w: q.w, x: q.x, id: q.id, u: q.u, svg: q.svg }); miss = miss.slice(-100); }
  store.set(recordKey("er-miss"), miss);
  render();
}
function next() {
  const z = S.quiz; z.i++; z.picked = null;
  if (z.i >= z.qs.length) {
    const p = Math.round(z.score / z.qs.length * 100);
    if (z.unitId && UNIT[z.unitId].status !== "draft") { best[z.unitId] = Math.max(best[z.unitId] ?? 0, p); store.set(recordKey("er-best"), best); }
    go("result");
  } else render();
}

document.addEventListener("click", e => {
  const t = /** @type {HTMLElement} */ (e.target).closest("button"); if (!t) return;
  const d = t.dataset;
  if (d.grade != null) { S.grade = +d.grade; S.sample = S.pending = null; render(); }
  else if (d.subject != null) { S.subject = d.subject; S.sample = S.pending = null; render(); }
  else if (d.quiz) { const u = UNIT[d.quiz]; withUnits([u.id], () => startQuiz(`${gradeName(u.g)} · ${u.t}`, questionsFor(u), u.id)); }
  else if (d.cards) withUnits([d.cards], () => { S.cards = { unitId: d.cards, i: 0, flip: false }; go("cards"); });
  else if (d.mix != null) { const plan = mixPlan(pool()); if (plan.length) withUnits(plan.map(([u]) => u.id), () => startQuiz(`${S.subject ? "Focus quiz" : "Mixed quiz"} · ${scopeName()}`, shuffle(plan.flatMap(([u, n]) => questionsFor(u, n))).slice(0, QN))); }
  else if (d.miss != null) startQuiz("My mistakes", shuffle(miss).slice(0, QN));
  else if (d.review != null) startQuiz("Today's review", shuffle(window.ER_REVIEW.due).map(d => d.question ?? { ...GEN[d.gen](), u: d.unit }));
  else if (d.party != null) t.closest(".party").remove();
  else if (d.memory != null) { S.memUnit = S.memItem = null; go("memory"); }
  else if (d.munit) { S.memUnit = S.memUnit === d.munit ? null : d.munit; S.memItem = null; render(); }
  else if (d.mitem) { S.memItem = S.memItem === d.mitem ? null : d.mitem; render(); }
  else if (d.try != null) {
    const s = S.sample, c = s.c[+d.try], ok = c === s.a;
    document.querySelectorAll("[data-try]").forEach((/** @type {HTMLButtonElement} */ b, i) => { b.disabled = true; if (s.c[i] === s.a) b.classList.add("ok"); else if (i === +d.try) b.classList.add("bad"); });
    $("#tryhoot").innerHTML = ok ? hoot("cheer", "Great job!", "GREAT!") : hoot("oops", "Nice try! Here's the answer.", "OOPS!");
    const tx = $("#tx"); tx.hidden = false; tx.innerHTML = `<b>${ok ? "Correct!" : "Not quite."}</b> ${esc(s.x || "")} <button class="link" data-another>Another one →</button>`;
  }
  else if (d.another != null) { S.sample = null; render(); }
  else if (d.pick != null) answer(+d.pick);
  else if (d.next != null) next();
  else if (d.say != null) { const q = S.quiz.qs[S.quiz.i]; speak(q.q + ". " + q.c.map((c, i) => `${i + 1}: ${c}`).join(". ")); }
  else if (d.home != null) { S.sample = null; go("home"); }
  else if (d.retry != null) { const z = S.quiz; startQuiz(z.title, z.unitId ? questionsFor(UNIT[z.unitId]) : z.qs.map(({ c, ...q }) => q), z.unitId); }
  else if (d.redo != null) { startQuiz("Practice my mistakes", S.quiz.wrong.map(({ c, ...q }) => q)); }
  else if (d.flip != null) { S.cards.flip = !S.cards.flip; render(); }
  else if (d.prev != null) { S.cards.i--; S.cards.flip = false; render(); }
  else if (d.nextw != null) { const c = S.cards, u = UNIT[c.unitId]; if (c.i + 1 < u.words.length) { c.i++; c.flip = false; render(); } else startQuiz(`${gradeName(u.g)} · ${u.t}`, questionsFor(u), u.id); }
  else if (d.sayw != null) speak(UNIT[S.cards.unitId].words[S.cards.i][0]);
  else if (t.id === "hints") { hints = !hints; store.set("er-hints", hints); render(); }
  else if (t.id === "logo") { S.sample = null; go("home"); }
});

document.addEventListener("keydown", e => {
  const el = /** @type {HTMLElement} */ (e.target);
  if (el.matches("input,textarea") || el.closest("dialog") || e.metaKey || e.ctrlKey || e.altKey) return;
  if (S.view === "quiz") {
    if (/^[1-4]$/.test(e.key) && S.quiz.picked == null) answer(+e.key - 1);
    else if (e.key === "Enter" && S.quiz.picked != null && !el.matches("button")) next();
  } else if (S.view === "cards") {
    if (e.key === " " && !el.matches("button")) { e.preventDefault(); S.cards.flip = !S.cards.flip; render(); }
    if (e.key === "ArrowRight") $("[data-nextw]")?.click();
    if (e.key === "ArrowLeft" && S.cards.i) $("[data-prev]")?.click();
  }
});

// Keep the current quiz or cards if the page reloads in the viewer
window.claude?.hot?.snapshot?.(() => ({ view: S.view, grade: S.grade, subject: S.subject, quiz: S.quiz, cards: S.cards }));
const start = d => { if (d && d.view && VIEWS[d.view] && (d.view === "home" || d.quiz || d.cards)) Object.assign(S, d); render(); };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
