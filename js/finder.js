// The search field and its results. Home searches all classes, a class page searches its own.
import { index, ready, NAMES, LABEL, ext, topics } from "./content.js";
import { makeSearch } from "./search.js";
import { text, mathLines, esc } from "./draw.js";
import { $ } from "./ui.js";
import { core } from "./content.js";
let en = true; const T = (a, b) => (en ? a : b);       // the search speaks the language of its page
import { icon } from "./icons.js";
const STEP = 12;
let search = null;
export const finder = (sub) => ((en = !core.okul || !!NAMES[sub] || ext.lang?.(sub) === "en"), `<div class="find" role="search"><label class="ch">${icon("search")}<input id="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${T("Search", "Ara")}" aria-label="${sub ? T(`Search ${LABEL[sub]}`, `${LABEL[sub]} içinde ara`) : T("Search all classes", "Bütün derslerde ara")}"></label><p class="sr" id="said" role="status"></p><div id="hits"></div></div>`);
const hit = (o, i, sub) => { const c = o.s === "calc";
  return `<article class="bl hit" data-s="${o.s}">${o.s === sub ? "" : `<small>${LABEL[o.s]}</small>`}<h3>${text(o.w, c)}${o.tr ? ` <em lang="tr">${esc(o.tr)}</em>` : ""}</h3>${o.m ? mathLines(o.m) : ""}${o.d ? `<p>${text(o.d, c)}</p>` : ""}<a class="ch b2" data-i="${i}" href="#/${o.h || (o.l ? "lesson/" + o.l : "topic/" + o.t)}">${icon("book-open")}${T("Open the lesson", "Derse git")}</a></article>`; };
export function wireFinder(sub) {
  const box = $("#q"), hits = $("#hits"); let shown = STEP;
  const draw = async () => {
    const q = box.value.trim(); document.body.classList.toggle("finding", !!q);
    history.replaceState(q ? { q } : null, "");           // the back button brings the search back
    if (!q) { hits.innerHTML = ""; $("#said").textContent = ""; return; }
    try { await ready(); } catch { hits.innerHTML = `<p>${T("The search did not load. Check your internet and try again.", "Arama yüklenmedi. İnternetine bak ve tekrar dene.")}</p>`; return; }
    if (!box.isConnected || box.value.trim() !== q) return;
    search ||= makeSearch(ext.rows ? [...index, ...ext.rows] : index);
    let list = search(q, sub), head = "";
    if (!list.length && sub) { list = search(q); if (list.length) head = `<p>${T(`Not in ${LABEL[sub]}. Found in your other classes.`, `${LABEL[sub]} dersinde yok. Diğer derslerde bulundu.`)}</p>`; }
    $("#said").textContent = list.length ? T(`${list.length} found`, `${list.length} sonuç`) : T("Nothing found", "Sonuç yok");
    hits.innerHTML = list.length ? head + list.slice(0, shown).map((o, i) => hit(o, i, sub)).join("") + (list.length > shown ? `<button class="ch b2" id="more">${T("Show more", "Daha fazla")}</button>` : "") : `<p class="none">${T("Nothing found for", "Sonuç yok")} <b>${esc(q)}</b></p>`;
    hits.querySelectorAll("a[data-i]").forEach((a) => a.addEventListener("click", () => { const o = list[+a.dataset.i]; if (o.b !== undefined) sessionStorage.setItem("lessonAt", o.b); }));
    hits.querySelector("#more")?.addEventListener("click", () => { shown += STEP; draw(); });
  };
  box.addEventListener("input", () => { shown = STEP; draw(); scrollTo(0, 0); });
  box.addEventListener("keydown", (e) => { if (e.key === "Enter") box.blur(); if (e.key === "Escape") { box.value = ""; draw(); } });
  if (history.state?.q) { box.value = history.state.q; draw(); }
}
