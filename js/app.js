import { start } from "./store.js";
import { loadCore, ready } from "./content.js";
import { home } from "./home.js";
import * as P from "./pages.js";
import { resume } from "./quiz.js";
import { importHere } from "./import.js";
import { app, toast, go } from "./ui.js";

const ROUTES = { learn: P.learn, topic: P.topic, lesson: P.lesson, cards: P.cards, formulas: () => P.formulas(), lab: () => P.lab(), mock: (x) => (x ? resume("mock") : P.mock()), run: () => resume("run"), history: () => P.history() };
let turn = 0;
async function route() {
  const [, name, arg] = location.hash.split("/"), mine = ++turn;
  if (!name) return home();
  if (!ROUTES[name]) return go("#/");
  try { await ready(); if (mine === turn) ROUTES[name](arg); }
  catch (e) { console.error(e); if (mine === turn) app.innerHTML = `<main class="pg"><h1>This did not load</h1><p>Check your internet and try again.</p><a class="go ch" href="#/">Home</a></main>`; }
}
addEventListener("hashchange", route);
addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector("dialog")) document.querySelector("#x")?.click(); });
try {
  await Promise.all([start(), loadCore()]);
  await route();
  ready().then(() => { const n = importHere(); if (n) { toast(`${n} old answers moved here`); if (!location.hash.split("/")[1]) home(); } }).catch(() => {});
} catch (e) { console.error(e); app.innerHTML = `<main class="pg"><h1>This did not load</h1><p>Check your internet and open the page again.</p></main>`; }
if ("serviceWorker" in navigator && !/^(localhost|127)/.test(location.hostname) || new URLSearchParams(location.search).has("sw")) navigator.serviceWorker?.register("sw.js");
