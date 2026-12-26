// La petite fenêtre « Triche », posée dans un coin de l'écran, à côté de l'app et sans rien y changer.
// On la déplace par son titre, on la réduit d'un clic ; place et état retenus.
import { COMPAGNONS } from "../../js/compagnons.js";
import { FOLIES } from "../../js/folies.js";

// ---------- L'heure ----------
// L'app demande l'heure de l'appareil (isNight de js/behavior.js) : on répond midi ou 23 h.
const vraieHeure = Date.prototype.getHours, HEURES = { jour: 12, nuit: 23 };
let heure = localStorage.getItem("triche_heure") ?? "auto";
Date.prototype.getHours = function () { return HEURES[heure] ?? vraieHeure.call(this); };

// ---------- La fenêtre ----------
const NOMS = { ovni: "Ovni", canards: "Famille de canards", pince: "Pince de fête foraine", disco: "Boule disco", eternue: "Éternuement", carotte: "Carotte géante", lune: "À reculons", cache: "Cachette (Espionner)" };
const folies = [...new Set(Object.values(FOLIES).flatMap(Object.keys))];
const ONGLETS = [["partie", "Partie"], ["boutique", "Boutique"], ["animal", "Animal"], ["moments", "Moments"]];
const options = liste => liste.map(([v, n]) => `<option value="${v}">${n}</option>`).join("");
const jauge = (id, nom) => `<div class="l"><span>${nom} <b data-v="${id}"></b></span><div>${[0, 50, 100].map(v => `<button data-jauge="${id}" data-n="${v}">${v}</button>`).join("")}</div></div>`;

const hote = document.createElement("div");
hote.id = "triche";
const racine = hote.attachShadow({ mode: "open" });
racine.innerHTML = `
<style>
  :host([hidden]) { display: none; }
  :host { position: fixed; z-index: 2147483000; right: 12px; top: 12px; font: 14px/1.3 var(--font-body, system-ui); color: var(--ink, #17261f); }
  section { width: 272px; max-height: calc(100vh - 24px); display: flex; flex-direction: column; background: var(--card, #fffdf8); border: 2px solid var(--ink, #17261f); border-radius: 14px; box-shadow: 0 6px 20px #0004; overflow: hidden; }
  header { display: flex; align-items: center; justify-content: space-between; padding: 6px 6px 6px 12px; background: var(--forest, #17694f); color: var(--on-accent, #fff); font-weight: 700; cursor: move; touch-action: none; user-select: none; }
  header button { min-width: 32px; background: transparent; color: inherit; border-color: currentColor; }
  main { overflow-y: auto; padding: 8px 12px 10px; }
  nav { display: flex; gap: 4px; margin-bottom: 4px; } nav button { flex: 1; padding: 2px 4px; font-size: 13px; }
  [data-page][hidden] { display: none; } small { display: block; color: var(--ink-soft, #4a5a51); }
  .reduite section { width: auto; } .reduite main { display: none; } .reduite header { gap: 10px; }
  .l { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px; padding: 6px 0; border-top: 1px solid var(--paper-rule, #ddceb3); }
  [data-page] > .l:first-child { border-top: 0; }
  .l > div { display: flex; flex-wrap: wrap; gap: 4px; }
  button, select { font: inherit; min-height: 28px; padding: 2px 8px; color: inherit; background: var(--paper, #fbf3e6); border: 1.5px solid var(--ink, #17261f); border-radius: 8px; cursor: pointer; }
  select { max-width: 158px; }
  button:hover { background: var(--sun-soft, #ffefc8); color: var(--ink, #17261f); }
  button:focus-visible, select:focus-visible { outline: 3px solid var(--sun, #f6b93b); outline-offset: 1px; }
  button[aria-pressed=true] { background: var(--forest, #17694f); color: var(--on-accent, #fff); }
  :host([aria-busy=true]) main { opacity: .6; pointer-events: none; }
  p { margin: 6px 0 0; } p:empty { display: none; } p { color: var(--tomato-deep, #a5301c); }
</style>
<div id="f"><section role="region" aria-label="Triche">
  <header><span>Triche</span><button id="reduire"></button></header>
  <main>
    <nav>${ONGLETS.map(([id, n]) => `<button data-onglet="${id}">${n}</button>`).join("")}</nav>
    <div data-page="partie">
    <div class="l"><span>Heure</span><div>${[["auto", "Auto"], ["jour", "Jour"], ["nuit", "Nuit"]].map(([h, n]) => `<button data-heure="${h}">${n}</button>`).join("")}</div></div>
    <div class="l"><span>Pièces <b data-v="pieces"></b></span><div><button data-a="pieces" data-n="100">+100</button><button data-a="pieces" data-n="1000">+1000</button><button data-a="pieces" data-n="-1000000">Zéro</button></div></div>
    <div class="l"><span>Leçons <b data-v="lecons"></b></span><div><button data-lecon="-1" aria-label="Une leçon de moins">−1</button><button data-lecon="1" aria-label="Une leçon de plus">+1</button><button data-lecon="tout">Toutes</button><button data-lecon="rien">Aucune</button></div></div>
    <div class="l"><span>Commencer à la leçon</span><div><button data-a="depart" data-n="1">1</button><button data-a="depart" data-n="7">7</button><button data-a="depart" data-n="99">Au plus haut</button></div></div>
    <div class="l"><span>Langue</span><select data-s="langue" aria-label="Langue">${options([["espagnol", "Espagnol"], ["lingala", "Lingala"], ["anglais", "Anglais"]])}</select></div>
    <div class="l"><button data-a="memoire" data-n="3">Mémoire : + 3 jours</button><button data-a="notes">Notes variées</button></div>
    <div class="l"><button data-a="recommencer">Recommencer la partie de test</button><button data-a="inscription">Refaire l'inscription</button></div>
    </div><div data-page="boutique">
    <div class="l"><button id="cadenas">Cadenas ouverts</button></div>
    <div class="l"><button data-a="toutAvoir">Tout avoir</button><button data-a="viderSac">Vider mon sac</button></div>
    <small>« Tout avoir » range les objets dans Aménager, « Mes affaires » : à toi de les sortir ou de les mettre.</small>
    </div><div data-page="animal">
    <div class="l"><span>Animal</span><select data-s="animal" aria-label="Animal">${options(Object.values(COMPAGNONS).map(c => [c.look, c.fr]))}</select></div>
    ${jauge("ventre", "Ventre")}${jauge("amour", "Amour")}${jauge("sante", "Santé")}
    <div class="l"><span>Âge <b data-v="xp"></b></span><div>${[["Bébé", 0], ["Petit", 50], ["Ado", 170], ["Adulte", 400]].map(([n, xp]) => `<button data-a="age" data-n="${xp}">${n}</button>`).join("")}<button data-a="session">+1 leçon</button><button data-a="avant" data-n="177">D’avant</button></div></div>
    <div class="l"><span>Maladie</span><div><button data-a="fievre">Fièvre</button><button data-a="guerir">Guérir</button></div></div>
    </div><div data-page="moments">
    <div class="l"><span>À lancer</span><div><button data-a="urgence">Urgence</button>${[1, 2, 3].map(n => `<button data-a="farce" data-n="${n}">Farce ${n}</button>`).join("")}<button data-a="lettre">Lettre</button><button data-a="defi">Défi</button><button data-a="seul">Seul</button><button data-a="calme">Tout arrêter</button></div></div>
    <div class="l"><span>Folie</span><div><select id="folie" aria-label="Coup de folie">${options(folies.map(f => [f, NOMS[f] ?? f]))}</select><button id="jouer">Jouer</button></div></div>
    <div class="l"><span>Envie</span><div><select id="envie" aria-label="Envie de l'animal">${options([["hunt", "Chasser"], ["zoom", "Course folle"], ["explore", "Flâner"], ["greet", "Bonjour"], ["offer", "Proposer un jouet"]])}</select><button id="envier">Jouer</button></div></div>
    <div class="l"><span>Il parle</span><div><select id="parole" aria-label="Ce qu'il dit">${options([["bonjour", "Bonjour"], ["faim", "J'ai faim"], ["ennui", "Viens ici"], ["merci", "Merci"], ["bien", "Je vais bien"], ["malade", "Malade"], ["contente", "Content"], ["secret", "Phrase secrète comprise"]])}</select><button id="parler">Dire</button></div></div>
    <div class="l"><button id="paroleNeuve">Comme la première fois qu'il parle</button><button id="rencontre">Revivre la rencontre</button></div>
    </div>
    <p role="status"></p>
  </main>
</section></div>`;
document.documentElement.append(hote); // hors de <body> : rien de l'app ne le déplace ni ne le recouvre

const $ = s => racine.querySelector(s), $$ = s => racine.querySelectorAll(s);
const dire = m => { $("p").textContent = m; borner(); };
let etat = null;

function montrer() {
  $$("[data-heure]").forEach(b => b.setAttribute("aria-pressed", b.dataset.heure === heure));
  if (!etat) return;
  $$("[data-v]").forEach(b => { const k = b.dataset.v; b.textContent = k === "lecons" ? `${etat.lecons} / ${etat.total}` : etat[k]; });
  $$("[data-s]").forEach(s => { s.value = etat[s.dataset.s]; });
  $("#cadenas").setAttribute("aria-pressed", etat.cadenas);
}
async function envoyer(chemin, valeur) {
  const r = await fetch(`/__triche/${chemin}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ valeur }) });
  const corps = await r.json();
  if (!r.ok) throw new Error(corps.message);
  etat = corps; montrer();
}
const lire = () => envoyer("etat").catch(e => dire(e.message));

// Leçons, langue et animal : l'app ne les relit qu'au démarrage, on la recharge
const RECHARGER = new Set(["inscription", "lecons", "depart", "notes", "langue", "animal", "recommencer"]);
async function agir(nom, valeur) {
  dire(""); hote.setAttribute("aria-busy", "true");
  try {
    await envoyer(`agir/${nom}`, valeur);
    if (nom === "recommencer" || nom === "inscription") for (const k of Object.keys(localStorage)) if (/^(inscription|quiz_|practice_|memoire_|notes_|duel_seen_|folie_|parole_|depart_|resultats)/.test(k)) localStorage.removeItem(k);
    // La fausse connexion est dans supabase.js
    if (nom === "inscription") localStorage.setItem("triche_deconnecte", "1"); else if (nom === "recommencer") localStorage.removeItem("triche_deconnecte");
    if (RECHARGER.has(nom)) { const u = new URL(location.href); u.searchParams.delete("inscription"); if (u.href === location.href) location.reload(); else location.replace(u); }
    else document.dispatchEvent(new Event("visibilitychange")); // « retour dans l'app » : elle relit son état
  } catch (e) { dire(e.message); } finally { hote.removeAttribute("aria-busy"); }
}

racine.addEventListener("click", ({ target }) => {
  const b = target.closest("button"), d = b?.dataset;
  if (!b) return;
  if (d.onglet) ouvrir(d.onglet);
  else if (d.heure) {
    heure = d.heure; localStorage.setItem("triche_heure", heure); montrer();
    window.__scene?.eclaire(); // tout de suite, sans attendre la prochaine vérification
  } else if (d.a) agir(d.a, d.n && Number(d.n));
  else if (d.jauge) agir("jauge", { nom: d.jauge, valeur: Number(d.n) });
  else if (d.lecon && etat) agir("lecons", d.lecon === "tout" ? etat.total : d.lecon === "rien" ? 0 : etat.lecons + Number(d.lecon));
  else if (b.id === "cadenas") agir("cadenas", !etat?.cadenas);
  else if (b.id === "jouer") jouer($("#folie").value);
  else if (b.id === "envier") jouer($("#envie").value, 32, "envie");
  else if (b.id === "parler") jouer($("#parole").value, 32, "parole");
  else if (b.id === "paroleNeuve") { for (const k of Object.keys(localStorage)) if (k.startsWith("parole_")) localStorage.removeItem(k); location.reload(); }
  else if (b.id === "rencontre") revivre();
  else if (b.id === "reduire") reduire(!$("#f").classList.contains("reduite"));
});
$$("[data-s]").forEach(s => s.addEventListener("change", () => agir(s.dataset.s, s.value)));

// Le premier jour : le nom effacé dans la partie, l'étape 1 sur l'appareil
async function revivre() {
  await agir("premierJour");
  localStorage.setItem("parole_00000001-1111-1111-1111-111111111111", JSON.stringify({ rencontre: 1 })); sessionStorage.removeItem("name_later");
  location.reload();
}
// Il finit d'abord ce qu'il fait : on réessaie pendant 8 s
let essai;
function jouer(nom, reste = 32, quoi = "folie") { // quoi : "folie" (js/folies.js) ou "envie" (js/envies.js)
  clearTimeout(essai);
  if (quoi === "parole" ? window.__parole?.(nom) : window.__scene?.[quoi](nom)) return dire("");
  dire(reste ? "Il finit ce qu'il fait…" : quoi === "envie" ? "Impossible maintenant : occupé, triste, malade, pas de proie (la nuit) ou pas de jouet à lancer."
    : "Impossible maintenant : il est occupé, triste, malade ou hors du cadre.");
  if (reste) essai = setTimeout(jouer, 250, nom, reste - 1, quoi);
}
function ouvrir(id) {
  $$("[data-page]").forEach(p => { p.hidden = p.dataset.page !== id; });
  $$("[data-onglet]").forEach(b => b.setAttribute("aria-pressed", b.dataset.onglet === id));
  localStorage.setItem("triche_onglet", id);
  borner();
}
function reduire(oui) {
  $("#f").classList.toggle("reduite", oui);
  $("#reduire").textContent = oui ? "+" : "–";
  $("#reduire").setAttribute("aria-label", oui ? "Agrandir" : "Réduire");
  localStorage.setItem("triche_reduite", oui ? "1" : "");
  borner();
}

// Déplacer par le titre, sans jamais sortir de l'écran. y = haut de la fenêtre ; EN_BAS : collée au bas,
// elle y reste quand sa hauteur change (onglet, réduite).
const EN_BAS = 1e5, MARGE = 12;
let place = JSON.parse(localStorage.getItem("triche_place") ?? "null") ?? { x: MARGE, y: EN_BAS };
function borner() {
  const r = hote.getBoundingClientRect(), dans = (v, max) => Math.max(0, Math.min(max, v));
  hote.style.right = `${dans(place.x, innerWidth - r.width)}px`;
  hote.style.top = `${dans(place.y, innerHeight - r.height - (place.y === EN_BAS ? MARGE : 0))}px`;
}
const titre = $("header");
titre.addEventListener("pointerdown", e => {
  if (e.target.closest("button")) return;
  const r = hote.getBoundingClientRect(), de = { x: e.clientX + innerWidth - r.right, y: e.clientY - r.top };
  titre.setPointerCapture(e.pointerId);
  const bouge = m => { place = { x: de.x - m.clientX, y: m.clientY - de.y }; borner(); };
  titre.addEventListener("pointermove", bouge);
  titre.addEventListener("lostpointercapture", () => {
    titre.removeEventListener("pointermove", bouge);
    if (hote.getBoundingClientRect().bottom > innerHeight - 2 * MARGE) place.y = EN_BAS;
    borner(); localStorage.setItem("triche_place", JSON.stringify(place));
  }, { once: true });
});
addEventListener("resize", borner);

// Ce que l'app change (achat, repas, leçon…) se lit aussi ici
let bientot;
addEventListener("triche:maj", () => { clearTimeout(bientot); bientot = setTimeout(lire, 200); });
const onglet = localStorage.getItem("triche_onglet");
ouvrir(ONGLETS.some(([id]) => id === onglet) ? onglet : "partie");
reduire(Boolean(localStorage.getItem("triche_reduite")));
montrer();
lire();

// Un lien à donner pour essayer l'inscription : …/Capy/?inscription (la fenêtre se cache dans cet onglet)
if (new URLSearchParams(location.search).has("inscription")) { sessionStorage.setItem("triche_cachee", "1"); agir("inscription"); }
hote.hidden = Boolean(sessionStorage.getItem("triche_cachee"));
