import { start } from "./store.js";
import { core, loadCore, ready } from "./content.js";
import { home } from "./home.js";
import * as P from "./pages.js";
import { resume, quitCalc } from "./quiz.js";
import { stopTrackpad } from "./pad.js";
import { importHere } from "./import.js";
import { app, toast, go, T } from "./ui.js";

const ROUTES = { learn: P.learn, topic: P.topic, lesson: P.lesson, read: P.read, cards: P.cards, formulas: () => P.formulas(), sheet: P.sheet, plan: () => P.plan(), lab: () => P.lab(), mock: (x) => (x ? resume("mock") : P.mock()), run: () => resume("run"), history: () => P.history() };
let turn = 0;
async function route() {
  const [, name, arg] = location.hash.split("/"), mine = ++turn;
  if (!name) return home();
  if (!ROUTES[name]) return go("#/");
  try { await ready(); if (mine === turn) await ROUTES[name](arg); }
  catch (e) { console.error(e); if (mine === turn) app.innerHTML = `<main class="pg"><h1>${T("This did not load", "Bu sayfa yüklenmedi")}</h1><p>${T("Check your internet and try again.", "İnternetine bak ve tekrar dene.")}</p><div class="row"><button class="go ch" id="rt">${T("Try again", "Tekrar dene")}</button><a class="ch b2" href="#/">${T("Home", "Başa dön")}</a></div></main>`; const b = document.getElementById("rt"); if (b) b.onclick = route; }
}
addEventListener("hashchange", route);
// a page that stayed open over midnight says the right day again when you look at it
let shown = new Date().toDateString();
const newDay = () => { const d = new Date().toDateString(); if (d === shown || document.hidden || !document.querySelector("body.sea main,main.plan") || document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return; shown = d; route(); };
document.addEventListener("visibilitychange", newDay); addEventListener("focus", newDay); setInterval(newDay, 60000);
addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector("dialog") && !stopTrackpad() && !quitCalc()) document.querySelector("#x")?.click(); });
try {
  await Promise.all([start(), loadCore()]);
  if (core.okul) { const m = await import("./okul.js"); await m.install(); Object.assign(ROUTES, m.routes); }
  document.documentElement.lang = T("en", "tr");
  await route();
  ready().then(() => { const n = importHere(); if (n) { toast(`${n} old answers moved here`); if (!location.hash.split("/")[1]) home(); } }).catch(() => {});
} catch (e) { console.error(e); const tr = document.documentElement.dataset.one; app.innerHTML = `<main class="pg"><h1>${tr ? "Dersler yüklenmedi" : "This did not load"}</h1><p>${tr ? "İnternetine bak ve tekrar dene." : "Check your internet and try again."}</p><button class="go ch" id="rt">${tr ? "Tekrar dene" : "Try again"}</button></main>`; document.getElementById("rt").onclick = () => location.reload(); }
if ("serviceWorker" in navigator && !/^(localhost|127)/.test(location.hostname) || new URLSearchParams(location.search).has("sw")) worker();
// A new version saves itself in the background. The page then opens again by itself, but never during a question.
async function worker() {
  const sw = navigator.serviceWorker; if (!sw) return;
  let had = !!sw.controller, fresh = false;
  const busy = () => document.body.className.includes("quiz") || document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
  const take = () => { if (fresh && !busy()) { fresh = false; location.reload(); } };
  sw.addEventListener("controllerchange", () => { if (had) { fresh = true; take(); } had = true; });
  addEventListener("hashchange", () => setTimeout(take, 50));
  const reg = await sw.register("sw.js").catch(() => null);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { take(); reg?.update().catch(() => {}); } });
}
