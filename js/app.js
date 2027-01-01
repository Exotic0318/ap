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
  catch (e) { console.error(e); if (mine === turn) app.innerHTML = `<main class="pg"><h1>${T("This did not load", "Bu sayfa yüklenmedi")}</h1><p>${T("Check your internet and try again.", "İnternetine bak ve tekrar dene.")}</p><a class="go ch" href="#/">${T("Home", "Başa dön")}</a></main>`; }
}
addEventListener("hashchange", route);
addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector("dialog") && !stopTrackpad() && !quitCalc()) document.querySelector("#x")?.click(); });
try {
  await Promise.all([start(), loadCore()]);
  if (core.okul) { const m = await import("./okul.js"); await m.install(); Object.assign(ROUTES, m.routes); }
  document.documentElement.lang = T("en", "tr");
  await route();
  ready().then(() => { const n = importHere(); if (n) { toast(`${n} old answers moved here`); if (!location.hash.split("/")[1]) home(); } }).catch(() => {});
} catch (e) { console.error(e); app.innerHTML = `<main class="pg"><h1>This did not load</h1><p>Check your internet and open the page again.</p></main>`; }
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
