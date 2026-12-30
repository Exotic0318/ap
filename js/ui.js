// The page frame: one main area, one menu.
import { icon } from "./icons.js";
import { stopScene } from "./scene.js";
import { drawGraphs } from "./draw.js";
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const app = $("#app");
// Inside Kuzgun the site runs in a frame. Kuzgun hides its own menu there, so this menu gets one more item that leads back.
const inside = window !== window.parent;
if (inside) document.documentElement.classList.add("in");
let clean = null;
export const onLeave = (f) => (clean = f);
export const go = (hash) => { if (location.hash === hash) dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = hash; };
const MENU = [["#/", "sunset", "Today"], ["#/learn", "book-open", "Learn"], ["#/mock", "timer", "Mock"], ["#/history", "history", "History"]];
export function page(html, { menu = "", kind = "" } = {}) {
  if (clean) { clean(); clean = null; } stopScene(); $$("dialog").forEach((d) => d.remove());
  document.body.className = kind;
  app.innerHTML = (kind.includes("quiz") ? "" : `<nav aria-label="Main">${inside ? `<button id="out">${icon("calendar")}<span>Takvim</span></button>` : ""}${MENU.map(([h, i, n]) => `<a href="${h}"${menu === n ? ' aria-current="page"' : ""}>${icon(i)}<span>${n}</span></a>`).join("")}</nav>`) + html;
  if (inside) parent.postMessage({ ap: kind || "page" }, location.origin);
  on("#out", () => parent.postMessage({ ap: "leave" }, location.origin));
  drawGraphs(app); scrollTo(0, 0);
}
export function on(sel, fn) { $$(sel, app).forEach((b) => b.addEventListener("click", (e) => fn(b, e))); }
export function toast(t) { const d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3200); }
export const mins = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const dateText = (iso) => new Date(iso + "T12:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
