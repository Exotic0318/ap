// mathinput.js — parses a lightweight math expression the student types, renders it live with KaTeX,
// and evaluates it to a number at a given x value (or compares it to an expected value symbolically/numerically).
//
// Accepted syntax:
//   numbers, decimals, fractions: 3/4, -1.5
//   constants: pi, e
//   infinity: inf, infinity, +inf, -inf
//   variables: x (and y where needed), plus a / h for inverse / step problems
//   operators: + - * / ^   (unary - and +)
//   implicit multiplication: 2x, 3pi, 2(x+1), (x+1)(x-1), xh, xcos(x); sinx means sin(x)
//   functions: sqrt, cbrt, abs, ln, log (= log10), exp,
//              sin, cos, tan, csc, sec, cot,
//              asin/arcsin, acos/arccos, atan/arctan
//
// Not here on purpose: this is not a CAS. For symbolic comparison we compare numerically at several sample
// points (robust for continuous problems) plus a strict-text match for forms the teacher's key requires.

const CONST = { pi: Math.PI, e: Math.E, inf: Infinity, infinity: Infinity };
const FUNCS = {
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp,
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  csc: (x) => 1 / Math.sin(x), sec: (x) => 1 / Math.cos(x), cot: (x) => 1 / Math.tan(x),
  asin: Math.asin, arcsin: Math.asin, acos: Math.acos, arccos: Math.acos, atan: Math.atan, arctan: Math.atan,
};

// A run of letters like "xcos" or "2xh" is split into known names, longest first:
// function names and constants stay whole, anything else becomes single letters (xh = x*h).
const NAMES = [...Object.keys(FUNCS), ...Object.keys(CONST)].sort((a, b) => b.length - a.length);
function splitWord(w) {
  const out = [];
  for (let i = 0; i < w.length;) {
    const name = NAMES.find((n) => w.startsWith(n, i));
    if (name) { out.push(name); i += name.length; } else { out.push(w[i]); i++; }
  }
  return out;
}

// --- lexer / parser (recursive descent) ---
function tokenize(src) {
  const tokens = [];
  let i = 0;
  // Symbols a laptop keyboard or a copy can give: π, √, ×, ·, ÷, the real minus sign, ² and ³.
  const s = src.replace(/\s+/g, "").replace(/π/g, "pi").replace(/√/g, "sqrt").replace(/[×·⋅]/g, "*").replace(/÷/g, "/")
    .replace(/[−–]/g, "-").replace(/²/g, "^2").replace(/³/g, "^3")
    .replace(/[{[]/g, "(").replace(/[}\]]/g, ")");   // e^{-1} and [x+1] are brackets too
  const push = (t, v) => tokens.push({ t, v });
  while (i < s.length) {
    const c = s[i];
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      push("num", parseFloat(s.slice(i, j)));
      i = j; continue;
    }
    if (/[a-zA-Z]/.test(c)) {
      let j = i;
      while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
      for (const w of splitWord(s.slice(i, j).toLowerCase())) push("id", w);
      i = j; continue;
    }
    if ("+-±*/^(),".includes(c)) { push(c, c); i++; continue; }
    throw new Error(`unexpected '${c}'`);
  }
  // insert implicit multiplication between num/id/close-paren -> id/num/open-paren/func
  const out = [];
  for (let k = 0; k < tokens.length; k++) {
    const a = tokens[k], b = tokens[k + 1];
    out.push(a);
    if (!b) continue;
    const ag = a.t === "num" || a.t === "id" || a.t === ")";
    const bg = b.t === "num" || b.t === "id" || b.t === "(";
    // Functions following a number are implicit multiplication (2sin(x) = 2 * sin(x))
    // ...but never between a function name and its own bracket: sqrt(2) is a call, not sqrt * 2.
    // A function name is never multiplied by what follows: sin(x), and also sinx = sin(x).
    const isFunc = a.t === "id" && a.v in FUNCS;
    if (ag && bg && !isFunc) out.push({ t: "*", v: "*", imp: true });   // imp: written side by side, no * typed
  }
  return out;
}

function parse(src) {
  const tokens = tokenize(src);
  let p = 0;
  const peek = () => tokens[p];
  const eat = (t) => { if (!peek() || peek().t !== t) throw new Error(`expected ${t}`); return tokens[p++]; };

  function parseExpr() {
    let node = parseTerm();
    while (peek() && (peek().t === "+" || peek().t === "-" || peek().t === "±")) {
      const op = tokens[p++].t;
      node = { kind: "op", op, a: node, b: parseTerm() };
    }
    return node;
  }
  function parseTerm() {
    let node = parseUnary();
    while (peek() && (peek().t === "*" || peek().t === "/")) {
      const op = tokens[p++].t;
      node = { kind: "op", op, a: node, b: parseUnary() };
    }
    return node;
  }
  // A leading minus applies after the power: -x^2 is -(x^2), like on paper.
  function parseUnary() {
    if (peek() && (peek().t === "-" || peek().t === "+" || peek().t === "±")) {
      const op = tokens[p++].t;
      return { kind: "op", op, a: { kind: "num", v: 0 }, b: parseUnary() };
    }
    return parsePow();
  }
  function parsePow() {
    const base = parseAtom();
    if (peek() && peek().t === "^") {
      p++; let exp = parseUnary();
      // e^3x means e^(3x), the way it is written on paper (only for e, so x^2y stays x²·y).
      if (base.kind === "var" && base.name === "e" && (exp.kind === "num" || (exp.op === "-" && exp.a.v === 0 && exp.b.kind === "num")) && peek()?.imp && tokens[p + 1]?.t === "id" && !(tokens[p + 1].v in FUNCS)) {
        p++; exp = { kind: "op", op: "*", a: exp, b: parseAtom() };
      }
      return { kind: "op", op: "^", a: base, b: exp };
    }
    return base;
  }
  // The argument of a function whose name was just read: (…) or a bare power like x, 2x, x^2.
  function parseFuncArg(name) {
    if (peek()?.t === "(") { p++; const e = parseExpr(); eat(")"); return { kind: "call", name, args: [e] }; }
    let arg = parsePow();
    while (peek()?.imp && tokens[p + 1] && (tokens[p + 1].t === "num" || (tokens[p + 1].t === "id" && !(tokens[p + 1].v in FUNCS) && !(tokens[p + 1].v === "e" && tokens[p + 2]?.t === "^")))) {
      p++; arg = { kind: "op", op: "*", a: arg, b: parsePow() };
    }
    return { kind: "call", name, args: [arg] };
  }
  function parseAtom() {
    const t = peek(); if (!t) throw new Error("expected expression");
    if (t.t === "num") { p++; return { kind: "num", v: t.v }; }
    if (t.t === "(") { p++; const e = parseExpr(); eat(")"); return e; }
    if (t.t === "id") {
      p++;
      // sin^2(x), sec^2 x: a power right after a function name squares the whole function, as on paper.
      if (t.v in FUNCS && peek()?.t === "^" && tokens[p + 1]?.t === "num" && (tokens[p + 2]?.imp || tokens[p + 2]?.t === "(")) {
        p++; const n = { kind: "num", v: tokens[p++].v };
        if (peek()?.imp) p++;                                 // the implicit * between "2" and "(x)" or "x"
        const inner = parseFuncArg(t.v);
        return { kind: "op", op: "^", a: inner, b: n };
      }
      if (peek() && peek().t === "(") {
        p++; const args = [parseExpr()];
        while (peek() && peek().t === ",") { p++; args.push(parseExpr()); }
        eat(")");
        return { kind: "call", name: t.v, args };
      }
      // sin x, ln x, sin x^2 (no brackets): the function takes the next power, as on paper.
      // cos2x and sin 3x mean cos(2x) and sin(3x): numbers and letters written side by side stay inside,
      // but another function starts a new factor (sinx cosx = sin(x)cos(x)).
      if (t.v in FUNCS && peek() && (peek().t === "id" || peek().t === "num")) {
        let arg = parsePow();
        while (peek()?.imp && tokens[p + 1] && (tokens[p + 1].t === "num" || (tokens[p + 1].t === "id" && !(tokens[p + 1].v in FUNCS) && !(tokens[p + 1].v === "e" && tokens[p + 2]?.t === "^")))) {
          p++; arg = { kind: "op", op: "*", a: arg, b: parsePow() };
        }
        return { kind: "call", name: t.v, args: [arg] };
      }
      return { kind: "var", name: t.v };
    }
    throw new Error(`unexpected token`);
  }

  const node = parseExpr();
  if (p < tokens.length) throw new Error("trailing tokens");
  return node;
}

function varsOf(node, out = new Set()) {
  if (node.kind === "var" && !(node.name in CONST)) out.add(node.name);
  if (node.kind === "op") { varsOf(node.a, out); varsOf(node.b, out); }
  if (node.kind === "call") node.args.forEach((a) => varsOf(a, out));
  return out;
}
function hasVar(node, name) {
  if (node.kind === "var") return node.name === name;
  if (node.kind === "op") return hasVar(node.a, name) || hasVar(node.b, name);
  if (node.kind === "call") return node.args.some((a) => hasVar(a, name));
  return false;
}

export function evalAt(node, env) {
  switch (node.kind) {
    case "solveY": {
      // L = R is linear in y here (a line), so y is where L - R crosses zero.
      const F = (y) => evalAt(node.L, { ...env, y }) - evalAt(node.R, { ...env, y });
      const f0 = F(0), f1 = F(1);
      return -f0 / (f1 - f0);
    }
    case "num": return node.v;
    case "var":
      if (node.name in env) return env[node.name];
      if (node.name in CONST) return CONST[node.name];
      throw new Error(`unknown identifier: ${node.name}`);
    case "op": {
      const a = evalAt(node.a, env), b = evalAt(node.b, env);
      switch (node.op) {
        case "±": throw new Error("two values");
        case "+": return a + b;
        case "-": return a - b;
        case "*": return a * b;
        case "/": return a / b;
        case "^": {
          const q = node.b;   // (-3)^(1/3): an odd root of a negative number is real
          if (a < 0 && q.op === "/" && q.a.kind === "num" && q.b.kind === "num" && Number.isInteger(q.a.v) && q.b.v % 2 === 1) return (q.a.v % 2 ? -1 : 1) * Math.pow(-a, b);
          return Math.pow(a, b);
        }
      }
      return NaN;
    }
    case "call": {
      const f = FUNCS[node.name];
      if (!f) throw new Error(`unknown function: ${node.name}`);
      return f(evalAt(node.args[0], env));
    }
  }
}

export function parseExpr(src) { return parse(src); }

// Compare student's answer to the key's expected form. Returns true if equivalent.
// - expected can be { num: <number>, tol?: <tol> }  → numeric compare of the whole expression
// - expected can be { expr: "<source>" }            → evaluate both at several x-values (and maybe h) and match
// - expected can be { set: [v1, v2, ...] }          → expression value matches any (useful for "which x" answers)
// - expected can be { text: "<string>"|[...] }      → strict normalized text match (for symbolic/notation answers)
// Units after a number ("1 m/s", "28 meters", "5 min") are fine on a number answer: they are cut off before checking.
const U1 = String.raw`(?:cubic|square|sq|cu)\.?\s+[a-z]+|(?:milli|centi|kilo)?(?:met(?:er|re)|gram|lit(?:er|re))s?|mm|cm|km|mg|kg|mi|ft|feet|foot|in|inch(?:es)?|miles?|m|units?|milliseconds?|ms|sec|seconds?|s|min|minutes?|hrs?|hours?|h|days?|weeks?|months?|years?|yrs?|radians?|rad|(?:°|degrees?)\s*(?:celsius|fahrenheit|c|f)?|celsius|fahrenheit|c|f|ml|l|gallons?|gal|lux|lx|people|persons?|students|users|bacteria|cars?|items?|dollars?|tons?|tonnes?|kwh|kilowatt[\s-]*hours?|kilowatts?|kw|g|pounds?|lbs?|beats?|bpm`;
const POW = String.raw`(?:\s*(?:\^?[23]|[²³]|squared|cubed))?`;
// A unit only counts after a finished number (a digit, a bracket, pi or e), so "-sqrt3" or "2sin(1)" are never cut.
const UNIT = new RegExp(`(?<=[\\d)π]|pi|(?<![a-z])e)\\s*(?:${U1})${POW}(?:\\s*(?:\\/|per)\\s*(?:${U1})${POW})*\\.?$|(?<=[\\d)π]|pi|(?<![a-z])e)\\s+per\\s+(?:${U1})\\.?$|(?<=\\d)\\s*%$`, "i");
const cutUnit = (s) => s.replace(UNIT, "").trim();
// "-1±√17" is two values, and the sign can stand anywhere in the answer.
const PM = /±|\+\s*\/\s*-|\+\s*-/g;
const bothSigns = (p) => (p.search(PM) < 0 ? [p] : [p.replace(PM, (m, at) => (at ? "+" : "")), p.replace(PM, "-")]);
export function checkAnswer(studentText, expected, opts = {}) {
  let raw = (studentText || "").trim();
  if (typeof expected.num === "number") raw = cutUnit(raw.replace(/(\d),(?=\d{3}(?!\d))/g, "$1"));   // 3,000 is one number
  else if (Array.isArray(expected.set)) raw = cutUnit(raw);
  if (!raw) return { ok: false, reason: "empty" };
  // "All values" answers: the student lists them ("1, 3", "x=1 and x=3", "±2"). Every listed value must be
  // right and every value in the key must be listed, so half an answer is not full marks.
  if (Array.isArray(expected.set)) {
    const tolS = expected.tol || 1e-4;
    const pieces = raw.split(/,|;|\band\b|\bor\b/i).map((p) => cutUnit(p.trim().replace(/^[a-z]'*(\([^()=]*\))?\s*[=≈]\s*/i, ""))).filter(Boolean).flatMap(bothSigns);
    const got = [];
    for (const p of pieces) {
      let v; try { v = evalAt(parse(p), {}); } catch (e) { return { ok: false, unread: true, reason: "parse: " + e.message }; }
      const k = expected.set.findIndex((w) => approx(v, w, tolS));
      if (k < 0) return { ok: false, reason: "set" };
      got[k] = true;
    }
    const need = expected.set.filter((w, i) => expected.set.findIndex((x) => approx(x, w, 1e-9)) === i).length;
    return got.filter(Boolean).length >= need ? { ok: true } : { ok: false, reason: "set: not all values" };
  }
  // Allow equals: "f'(x) = 2x" → take RHS. A typed >= <= != is an inequality, not an equals sign.
  const plainEq = raw.replace(/[<>!]=/g, "");
  const text = plainEq.includes("=") ? raw.split(/(?<![<>!])=/).slice(-1)[0].trim() : raw;
  // Point-slope and other line forms: "y - 5 = 3(x - 2)" is solved for y, so it matches 3x - 1.
  let lineNode = null;
  if (raw.split("=").length === 2) {
    try {
      const [L, R] = raw.split("=").map((t) => parse(t.trim()));
      const vars = new Set([...varsOf(L), ...varsOf(R)]);
      const keyHasY = expected.expr && hasVar(parse(expected.expr), "y");
      if (vars.has("y") && [...vars].every((v) => v === "x" || v === "t" || v === "y") && !keyHasY) lineNode = { kind: "solveY", L, R };
    } catch { /* left side like f'(x): keep the right side only */ }
  }

  if (expected.text) {
    const want = Array.isArray(expected.text) ? expected.text : [expected.text];
    const n = normText(text), whole = normText(raw);
    for (const w of want) { const k = normText(w); if (k === n || k === whole) return { ok: true }; }
    return { ok: false, reason: "text" };
  }

  // Two results for a question with one number ("a=5, b=3"): not read as the last one.
  if (typeof expected.num === "number" && /[,;]|\band\b/i.test(raw)) return { ok: false, unread: true, reason: "list" };

  // Try to parse
  let node = lineNode;
  if (!node) try { node = parse(text); } catch (e) { return { ok: false, unread: true, reason: "parse: " + e.message }; }

  const tol = expected.tol || 1e-4;

  if (typeof expected.num === "number") {
    try {
      const v = evalAt(node, {});
      if (!isFinite(v) && !isFinite(expected.num)) {
        return { ok: Math.sign(v) === Math.sign(expected.num) };
      }
      if (approx(v, expected.num, tol)) return { ok: true };
      return { ok: false, reason: "num" };
    } catch (e) { return { ok: false, unread: true, reason: "eval: " + e.message }; }
  }

  if (Array.isArray(expected.set)) {
    try {
      const v = evalAt(node, {});
      for (const w of expected.set) if (approx(v, w, tol)) return { ok: true };
      return { ok: false, reason: "set" };
    } catch (e) { return { ok: false, unread: true, reason: "eval: " + e.message }; }
  }

  if (expected.expr) {
    let other;
    try { other = parse(expected.expr); } catch (e) { return { ok: false, reason: "key-parse: " + e.message }; }
    // Try at several sample points for every free variable (x; and h for difference-quotient steps)
    // t and u get the same values as x, so keys written in t (like 3t^2-12t+9) work too.
    const samples = opts.samples || [0.37, 1.23, -0.8, 2.11, 3.4];
    let used = 0;
    for (const x of samples) {
      let a, b;
      const env = { x, t: x, u: x, h: 0.001, y: 0.6 + 0.45 * x };   // y moves with x so x and y never cancel by accident
      try { a = evalAt(node, env); } catch (e) { return { ok: false, unread: true, reason: "eval@x=" + x + ": " + e.message }; }
      try { b = evalAt(other, env); } catch (e) { return { ok: false, reason: "key-eval@x=" + x + ": " + e.message }; }
      if (Number.isNaN(a) && Number.isNaN(b)) continue;   // outside both domains (sqrt, ln of a negative)
      if (!approx(a, b, Math.max(tol, 1e-4 * Math.abs(b)))) return { ok: false, reason: `diverges at x=${x}: ${a.toFixed(4)} vs ${b.toFixed(4)}` };
      used++;
    }
    return used >= 3 ? { ok: true } : { ok: false, reason: "too few test points" };
  }

  return { ok: false, reason: "no-expectation" };
}

function approx(a, b, tol) {
  if (!isFinite(a) || !isFinite(b)) return a === b;
  return Math.abs(a - b) < tol;
}

function normText(s) {
  // a full stop at the end and the typed forms of ≥ ≤ ≠ never change a word answer
  return String(s).toLowerCase().replace(/>=/g, "≥").replace(/<=/g, "≤").replace(/!=/g, "≠").replace(/[’']/g, "'")
    .replace(/\s+/g, "").replace(/\*/g, "").replace(/−/g, "-").replace(/,/g, "").replace(/[.!]+$/, "");
}

// Convert a source expression to TeX for live rendering.
// Simple formatter; good for the shapes the student types. Not a full pretty-printer.
export function toTeX(src) {
  if (!src || !src.trim()) return "";
  // "x = -2±√3": the name on the left and the two signs are kept, the rest is drawn as math
  const m = src.match(/^(\s*[a-z]\s*=)?(.*)$/is);
  try { return (m[1] || "") + teX(parse(m[2].replace(PM, "±")));
  } catch { return escapeTex(src); }
}

function teX(n, parentPrec = 0) {
  if (n.kind === "num") return isFinite(n.v) ? String(n.v) : (n.v > 0 ? "\\infty" : "-\\infty");
  if (n.kind === "var") {
    if (n.name === "pi") return "\\pi";
    if (n.name === "e") return "e";
    if (n.name === "inf" || n.name === "infinity") return "\\infty";
    return n.name;
  }
  if (n.kind === "call") {
    const inside = teX(n.args[0], 0);
    if (n.name === "sqrt") return `\\sqrt{${inside}}`;
    if (n.name === "cbrt") return `\\sqrt[3]{${inside}}`;
    if (n.name === "abs") return `\\left|${inside}\\right|`;
    const mapping = { ln: "\\ln", log: "\\log",
      sin: "\\sin", cos: "\\cos", tan: "\\tan", csc: "\\csc", sec: "\\sec", cot: "\\cot",
      asin: "\\arcsin", arcsin: "\\arcsin", acos: "\\arccos", arccos: "\\arccos", atan: "\\arctan", arctan: "\\arctan",
      exp: "\\exp" };
    return `${mapping[n.name] || `\\operatorname{${n.name}}`}\\left(${inside}\\right)`;
  }
  if (n.kind === "op") {
    const P = { "±": 1, "+": 1, "-": 1, "*": 2, "/": 2, "^": 4 };
    if (n.op === "/") return `\\frac{${teX(n.a, 0)}}{${teX(n.b, 0)}}`;
    if (n.op === "^") return `${teX(n.a, 5)}^{${teX(n.b, 0)}}`;
    const prec = P[n.op];
    const op = n.op === "±" ? " \\pm " : n.op === "*" ? " \\cdot " : n.op === "+" ? " + " : " - ";
    const sign = prec === 1 && n.a.kind === "num" && n.a.v === 0;   // a sign in front, not 0 minus something
    const txt = sign ? `${op.trim()} ${teX(n.b, 2)}` : `${teX(n.a, prec)}${op}${teX(n.b, prec + 1)}`;
    return prec < parentPrec ? `\\left(${txt}\\right)` : txt;
  }
  return "";
}

function escapeTex(s) { return String(s).replace(/([\\{}#$%&_^])/g, "\\$1"); }

// -- UI: the little toolbar above a math input -------------------------------
export function mountInput({ root, placeholder = "your answer", initial = "" }) {
  const wrap = document.createElement("div");
  const bar = document.createElement("div"); bar.className = "mathbar";
  const io = document.createElement("div"); io.className = "io";
  const input = document.createElement("input");
  input.type = "text"; input.placeholder = placeholder; input.autocomplete = "off"; input.autocapitalize = "none"; input.spellcheck = false;
  input.value = initial;
  input.setAttribute("inputmode", "text");
  io.appendChild(input);
  const live = document.createElement("div"); live.className = "live";
  wrap.appendChild(io); wrap.appendChild(live); wrap.appendChild(bar);
  root.appendChild(wrap);

  const chips = [
    ["x²", "^2"], ["xⁿ", "^"], ["√", "sqrt("],
    ["π", "pi"], ["e", "e"], ["( )", "()"],
    ["a/b", "/"], ["sin", "sin("], ["cos", "cos("],
    ["ln", "ln("], ["eˣ", "exp("], ["∞", "inf"],
  ];
  for (const [label, token] of chips) {
    const b = document.createElement("button"); b.type = "button"; b.textContent = label;
    b.addEventListener("click", () => {
      const start = input.selectionStart ?? input.value.length, end = input.selectionEnd ?? input.value.length;
      const insert = token === "()" ? "()" : token;
      input.value = input.value.slice(0, start) + insert + input.value.slice(end);
      const caret = start + (insert === "()" ? 1 : insert.length);
      input.setSelectionRange(caret, caret);
      input.focus();
      render();
    });
    bar.appendChild(b);
  }

  function render() {
    const tex = toTeX(input.value);
    try {
      if (!tex) { live.textContent = ""; return; }
      window.katex.render(tex, live, { throwOnError: false, output: "html" });
    } catch { live.textContent = tex; }
  }
  input.addEventListener("input", render);
  render();
  return { input, render };
}
