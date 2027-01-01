// The page frame: one main area, one menu.
import { icon } from "./icons.js";
import { core } from "./content.js";
import { drawGraphs } from "./draw.js";
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const app = $("#app");
// Inside Kuzgun the site runs in a frame. Kuzgun hides its own menu there, so this menu gets one more item that leads back.
const inside = window !== window.parent;
if (inside) document.documentElement.classList.add("in");
let clean = [];
export const onLeave = (f) => clean.push(f);
// The public AP site is English. In Kuzgun the pages for all classes are Turkish, a page of one class keeps the language of its exam.
export const T = (en, tr) => (core?.okul ? tr : en), loc = () => T("en-GB", "tr-TR");
export const go = (hash) => { if (location.hash === hash) dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = hash; };
const MENU = [["#/", "sunset", "Today", "Bugün"], ["#/learn", "book-open", "Learn", "Dersler"], ["#/mock", "timer", "Mock", "Deneme"], ["#/history", "history", "History", "Geçmiş"]];
// Light is the default. The small button in the corner turns the evening colours on.
export const dark = () => document.documentElement.dataset.theme === "dark";
export function theme(v) { document.documentElement.dataset.theme = v; try { localStorage.setItem("ap-theme", v); } catch { /* only for this visit */ } tell(); }
const tell = () => { document.querySelector("meta[name=theme-color]").content = kindNow === "sea" ? (dark() ? "#0f2a36" : "#c4e6e8") : dark() ? "#10232b" : "#f5fafa"; if (inside) parent.postMessage({ ap: kindNow || "page", dark: dark() }, location.origin); };
let kindNow = "";
export function page(html, { menu = "", kind = "" } = {}) {
  clean.splice(0).forEach((f) => f()); $$("dialog").forEach((d) => d.remove());
  document.body.className = kind;
  app.innerHTML = (kind.includes("quiz") ? "" : `<nav aria-label="${T("Main", "Ana menü")}">${inside ? `<button id="out">${icon("calendar")}<span>Takvim</span></button>` : ""}<a class="logo" href="#/"${inside ? ' aria-label="Lamplight, Takvim"' : ""}>Lamplight</a>${MENU.map(([h, i, n, tr]) => `<a href="${h}"${menu === n ? ' aria-current="page"' : ""}>${icon(i)}<span>${T(n, tr)}</span></a>`).join("")}</nav><button id="th" aria-label="${T("Light or dark", "Açık ya da koyu")}">${icon(dark() ? "sun" : "moon")}</button>`) + html;
  kindNow = kind; const sub = app.querySelector("main[data-s],.tag[data-s]")?.dataset.s; sub ? (document.body.dataset.s = sub) : delete document.body.dataset.s; tell();
  on("#th", (b) => { theme(dark() ? "light" : "dark"); b.innerHTML = icon(dark() ? "sun" : "moon"); });
  // inside Kuzgun the name leads to the Takvim tab. The phone has no name on top, so its menu keeps the Takvim button.
  const leave = () => parent.postMessage({ ap: "leave" }, location.origin);
  on("#out", leave); if (inside) $(".logo")?.addEventListener("click", (e) => { e.preventDefault(); leave(); });
  drawGraphs(app); scrollTo(0, 0);
}
export function on(sel, fn) { $$(sel, app).forEach((b) => b.addEventListener("click", (e) => fn(b, e))); }
export function toast(t) { const d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3200); }
export const mins = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const dateText = (iso) => new Date(iso + "T12:00").toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" });
