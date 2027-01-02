// The page frame: one main area, one menu.
import { icon } from "./icons.js";
import { core } from "./content.js";
import { drawGraphs } from "./draw.js";
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const app = $("#app");
// Inside Kuzgun the site runs in a frame next to Kuzgun's own menu, so this menu has no name and no way back.
const inside = window !== window.parent;
if (inside) document.documentElement.classList.add("in");
let clean = [];
export const onLeave = (f) => clean.push(f);
// The public AP site is English. In Kuzgun the pages for all classes are Turkish, a page of one class keeps the language of its exam.
export const T = (en, tr) => (core?.okul ? tr : en), loc = () => T("en-GB", "tr-TR");
export const go = (hash) => { if (location.hash === hash) dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = hash; };
const MENU = [["#/", "sunset", "Today", "Bugün"], ["#/learn", "book-open", "Learn", "Konular"], ["#/mock", "timer", "Mock", "Deneme"], ["#/history", "history", "History", "Geçmiş"]];
// Light is the default. The small button in the corner turns the evening colours on.
export const dark = () => document.documentElement.dataset.theme === "dark";
export function theme(v) { document.documentElement.dataset.theme = v; try { localStorage.setItem("ap-theme", v); } catch { /* only for this visit */ } tell(); }
const tell = () => { const c = getComputedStyle(document.documentElement), v = (n) => c.getPropertyValue(n).trim(), top = v(kindNow === "sea" ? "--sea" : "--bg"); document.querySelector("meta[name=theme-color]").content = top; if (inside) parent.postMessage({ ap: kindNow || "page", dark: dark(), top, low: v(app.querySelector(".ft") ? "--pan" : "--bg") }, location.origin); };
let kindNow = "";
export function page(html, { menu = "", kind = "" } = {}) {
  clean.splice(0).forEach((f) => f()); $$("dialog").forEach((d) => d.remove());
  document.body.className = kind;
  app.innerHTML = (kind.includes("quiz") ? "" : `<nav aria-label="${T("Main", "Ana menü")}">${inside ? "" : `<a class="logo" href="#/">Lamplight</a>`}${MENU.map(([h, i, n, tr]) => `<a href="${h}"${menu === n ? ' aria-current="page"' : ""}>${icon(i)}<span>${T(n, tr)}</span></a>`).join("")}</nav>${document.documentElement.dataset.one ? "" : `<button id="th" aria-label="${T("Light or dark", "Açık ya da koyu")}">${icon(dark() ? "sun" : "moon")}</button>`}`) + html;
  // pages below the four main ones have their own way back, so on phones and iPads in Kuzgun they need no second menu (dusk.css)
  document.body.classList.toggle("deep", /class="oks"|<a class="tb"/.test(html));
  kindNow = kind; const sub = app.querySelector("main[data-s],.tag[data-s]")?.dataset.s; sub ? (document.body.dataset.s = sub) : delete document.body.dataset.s; tell();
  on("#th", (b) => { theme(dark() ? "light" : "dark"); b.innerHTML = icon(dark() ? "sun" : "moon"); });
  drawGraphs(app); scrollTo(0, 0);
}
// a long one page summary gets a row of its headings on top, a tap goes there
export function jumps(root, after) {
  const h = $$("h2", root); if (h.length < 3 || !after) return; const d = document.createElement("div"); d.className = "jmp"; d.setAttribute("role", "group"); d.setAttribute("aria-label", document.documentElement.lang === "tr" ? "Başlıklar" : "Headings");
  h.forEach((x) => { const b = document.createElement("button"); b.className = "chip"; b.textContent = x.textContent; b.onclick = () => x.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" }); d.append(b); }); after.after(d);
}
export function on(sel, fn) { $$(sel, app).forEach((b) => b.addEventListener("click", (e) => fn(b, e))); }
export function toast(t) { const d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d);
  // it goes with the page it belongs to, so it never covers the buttons of the next one
  const t0 = Date.now(), off = () => { if (Date.now() - t0 > 600) { d.remove(); removeEventListener("hashchange", off); } }; addEventListener("hashchange", off); setTimeout(() => { d.remove(); removeEventListener("hashchange", off); }, 3200); }
export const mins = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const dateText = (iso) => new Date(iso + "T12:00").toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" });
