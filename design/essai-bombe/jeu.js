// Essai jetable : le déroulé d'une partie de Bombe contre un adversaire simulé.
import "@fontsource/young-serif/400.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "../../src/styles/global.css";
import { COMPAGNONS } from "../../js/compagnons.js";
import { pioche } from "./questions.js";
import { creeScene } from "./scene.js";
import * as son from "./sons.js";

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const url = new URLSearchParams(location.search), auto = url.has("auto"), rate = url.has("rate");
const attends = s => new Promise(r => setTimeout(r, s * 1000)), hasard = a => a[Math.floor(Math.random() * a.length)];
const pan = i => (i ? .5 : -.5);

// ---------- Réglages ----------
const reglages = { langue: "espagnol", base: "15", look: "renard-roux", ...JSON.parse(localStorage.getItem("essai_bombe") ?? "{}") };
const peins = () => $$(".groupe").forEach(g => g.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", reglages[g.dataset.cle] === b.dataset.v)));
$$(".groupe").forEach(g => g.addEventListener("click", e => { if (e.target.dataset.v) { reglages[g.dataset.cle] = e.target.dataset.v; localStorage.setItem("essai_bombe", JSON.stringify(reglages)); peins(); } }));
peins();

// ---------- Affichage ----------
const boite = $("#scene");
const relance = (sel, texte) => { const e = $(sel); if (texte) e.textContent = texte; e.classList.remove("oui"); void e.offsetWidth; e.classList.add("oui"); };
const annonce = t => { $(".annonce").innerHTML = ""; if (t) { const b = document.createElement("b"); b.textContent = t; $(".annonce").append(b); } };
const vies = p => $$(".joueur").forEach((j, i) => { j.classList.toggle("actif", p.porteur === i); j.querySelectorAll(".vie").forEach((v, k) => v.classList.toggle("perdue", k >= p.vies[i])); });
function mecheAffichee(p, duree, reste) {
  $(".corde").style.width = `${(100 * reste) / p.base}%`; $(".corde").style.opacity = reste > 0 ? 1 : 0;
  $(".sec").textContent = Math.ceil(reste); $(".meche").classList.toggle("chaud", reste > 0 && reste <= 5);
}
function montre(q, moi) {
  $(".consigne").textContent = moi ? "Vite, ça veut dire quoi ?" : "Le robot cherche…";
  $(".question").textContent = q.question;
  $(".choix").classList.toggle("autre", !moi);
  $(".choix").replaceChildren(...q.choix.map(c => { const b = document.createElement("button"); b.textContent = c; b.disabled = !moi; b.style.color = "inherit"; return b; }));
}

// ---------- Un tour : la mèche brûle jusqu'à la réponse. Renvoie "juste", "faux" ou "temps" ----------
function tour(p, scene, q, duree) {
  const i = p.porteur, moi = i === 0;
  montre(q, moi);
  const boutons = $$(".choix button");
  return new Promise(fini => {
    let reste = duree, avant = performance.now(), tic = 0, tac = 0, coeur = .4, clos = false;
    const repond = b => {
      if (clos) return; clos = true;
      const ok = b?.textContent === q.reponse;
      if (b) b.classList.add(ok ? "juste" : "faux");
      boutons.forEach(x => { x.disabled = true; });
      fini(b ? (ok ? "juste" : "faux") : "temps");
    };
    // L'adversaire simulé : il hésite entre les réponses, parfois jusqu'à la dernière seconde
    const joueSeul = (reussite, lent) => {
      const quand = Math.min(duree * .97, lent ? duree - .4 - Math.random() * 1.2 : 1.3 + Math.random() * duree * .5);
      const bon = boutons.find(b => b.textContent === q.reponse), choisi = Math.random() < reussite ? bon : hasard(boutons.filter(b => b !== bon));
      const hesite = () => { if (clos) return; boutons.forEach(b => b.classList.remove("hesite")); hasard(boutons).classList.add("hesite"); setTimeout(hesite, 350 + Math.random() * 700); };
      setTimeout(hesite, 500);
      setTimeout(() => { if (!clos) { boutons.forEach(b => b.classList.remove("hesite")); repond(choisi); } }, quand * 1000);
    };
    if (!moi) joueSeul(Math.max(.6, .84 - p.tours * .008 - (duree < 8 ? .08 : 0)), Math.random() < .22);
    else {
      boutons.forEach(b => b.addEventListener("pointerdown", () => repond(b)));
      if (auto) joueSeul(rate ? 0 : .7, Math.random() < .3);
    }
    const image = () => {
      if (clos) return;
      const n = performance.now(), dt = Math.min(.1, (n - avant) / 1000); avant = n; reste -= dt; // l'app en arrière-plan ne fait pas brûler la mèche
      const danger = Math.min(1, Math.max(0, 1 - reste / Math.min(9, duree * .9)));
      mecheAffichee(p, duree, Math.max(0, reste)); boite.style.setProperty("--danger", danger.toFixed(3));
      scene.brule(danger, Math.max(0, reste / duree)); son.doses({ danger, cote: i ? 1 : -1, allumee: true });
      if ((tic -= dt) <= 0) { son.joue("tic", { vol: .35 + .55 * danger, rate: tac ? .82 : 1, pan: pan(i) }); tac ^= 1; tic = reste > 8 ? 1 : reste > 5 ? .5 : reste > 2.5 ? .25 : .125; }
      if (reste < 6 && (coeur -= dt) <= 0) { son.joue("coeur", { vol: .5 + .8 * danger }); coeur = .42 + .5 * (reste / 6); }
      if (reste <= 0) repond(null); else requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
  });
}

// ---------- L'explosion ----------
let blague = 0;
async function explose(p, scene, resultat, q) {
  const i = p.porteur, moi = i === 0;
  p.vies[i]--;
  boite.style.setProperty("--danger", 0);
  $$(".choix button").forEach(b => { if (b.textContent === q.reponse) b.classList.add("juste"); });
  if (resultat === "faux") {            // tout s'arrête, on croit qu'elle s'est éteinte… une fois sur deux, on attend trop longtemps
    son.silence(true); son.joue(blague % 2 ? "pschit" : "scratch"); scene.regard(true); scene.bulle(i, "question", 1.2);
    if (blague++ % 2) { son.joue("grillon", { dans: .75 }); await attends(1.9); } else await attends(.75);
  }
  $(".meche").classList.remove("chaud"); mecheAffichee(p, 0, 0);
  scene.explose(i, [1, .62, .32, 0][p.vies[i]]);
  son.boum(i ? 1 : -1, moi); son.doses({ danger: 0, cote: 0, allumee: false });
  relance(".eclair"); relance(".cri"); if (moi) { relance(".suie"); navigator.vibrate?.([120, 40, 260]); }
  vies(p);
  const a = COMPAGNONS[p.looks[i]].famille, b = COMPAGNONS[p.looks[1 - i]].famille;
  son.joue("ooh", { vol: .8, dans: .25 }); son.joue("toux", { dans: 1.75, vol: .9, pan: pan(i) });
  if (Math.random() < .35) son.joue("fahh", { dans: 1.2 }); else son.joue(`stranger_${a}`, { dans: 1.15, rate: 1.15, pan: pan(i) });
  son.joue(hasard(["laugh_1", "laugh_2", "laugh_3", "laugh_4"]), { dans: 2.4, pan: pan(1 - i) }); son.joue("rires", { dans: 2.5, vol: .7 });
  setTimeout(() => scene.bulle(1 - i, "haha", 2), 2400);
  const s = p.duree(i);
  $(".consigne").textContent = `C'était : ${q.reponse}`;
  await attends(1.5);
  annonce(p.vies[i] ? `${moi ? "Ta mèche" : "Sa mèche"} n'a plus que ${s} secondes` : "Et de trois !");
  son.silence(false);
  await attends(2.4);
  annonce(b && "");
}

// ---------- La partie ----------
let scene = null;
async function partie() {
  const go = [$("#go"), $("#encore")]; go.forEach(b => { b.disabled = true; }); $("#go").textContent = "On allume la mèche…";
  const looks = [reglages.look, hasard(Object.keys(COMPAGNONS).filter(l => COMPAGNONS[l].famille !== COMPAGNONS[reglages.look].famille))];
  // Un son qui ne se charge pas ne bloque jamais la partie
  const pretSon = url.has("muet") ? null : Promise.race([son.demarre().catch(e => console.warn("son", e)), attends(8)]);
  scene?.ferme(); scene = await creeScene(boite, looks); await pretSon;
  go.forEach(b => { b.disabled = false; }); $("#go").textContent = "C'est parti !";
  $("#debut").hidden = $("#fin").hidden = true;

  const debut = performance.now(), base = +reglages.base;
  const p = { base, looks, vies: [3, 3], porteur: -1, tours: 0, passes: 0, use: 0,
    // Chaque explosion coûte un tiers de la mèche ; après deux minutes, elle raccourcit aussi à chaque tour, pour les deux
    duree: i => Math.max(2, Math.round(base * p.vies[i] / 3) - p.use) };
  window.__partie = p;
  const langues = [reglages.langue, reglages.langue === "espagnol" ? "lingala" : "espagnol"], questions = langues.map(pioche);
  vies(p); mecheAffichee(p, base, base); $(".question").textContent = $(".consigne").textContent = ""; $(".choix").replaceChildren();
  son.silence(false); son.doses({ danger: 0, cote: 0, allumee: false, attente: true });

  annonce("Qui commence ?"); son.joue("tambour", { vol: .8 });
  let premier = Math.random() < .5 ? 0 : 1;
  for (let k = 0; k < 6 + premier; k++) { $$(".joueur").forEach((j, i) => j.classList.toggle("actif", i === k % 2)); son.joue("count", { vol: .4 }); await attends(.16 + k * .05); }
  premier = (5 + premier) % 2;
  p.porteur = premier; vies(p); annonce(premier ? "Le robot commence" : "Tu commences !");
  son.joue("lance", { rate: .7 }); await scene.passe(premier, { duree: .8, haut: 0 });
  const recoit = i => { son.joue("attrape", { pan: pan(i) }); son.joue(`${Math.random() < .5 ? "hello" : "stranger"}_${COMPAGNONS[looks[i]].famille}`, { rate: 1.25, vol: .8, pan: pan(i), dans: .08 }); scene.bulle(i, "bang", 1); };
  recoit(premier);

  while (p.vies[0] && p.vies[1]) {
    const i = p.porteur; vies(p); annonce("");
    const q = questions[i](Math.floor(p.tours / 2));
    const r = await tour(p, scene, q, p.duree(i));
    p.tours++;
    if (performance.now() - debut > 120000) { if (!p.use) annonce("Les mèches raccourcissent !"); p.use++; }
    const juste = r === "juste";
    if (juste) {
      p.passes++; const limite = +$(".sec").textContent <= 3; // sauvé de justesse : la foule respire
      son.joue("good"); if (limite) { son.joue("ouf", { dans: .15 }); annonce("Ouf, de justesse !"); }
      boite.style.setProperty("--danger", 0); son.doses({ danger: 0, cote: 0, allumee: true });
      await attends(.18);
    } else { await explose(p, scene, r, q); if (!p.vies[i]) break; }
    p.porteur = 1 - i; vies(p);
    son.joue("lance", { pan: pan(i) * .3, rate: .95 + Math.random() * .2 });
    await scene.passe(1 - i, { tours: juste ? 1 : 2 });
    recoit(1 - i);
  }

  const gagne = p.vies[0] > 0; p.porteur = -1; vies(p); annonce("");
  scene.fin(gagne ? 0 : 1); son.doses({ danger: 0, cote: 0, allumee: false });
  son.joue(gagne ? "duel_win" : "duel_lose"); son.joue(gagne ? "joie" : "rires", { dans: .3, vol: .8 });
  $(".consigne").textContent = $(".question").textContent = ""; $(".choix").replaceChildren();
  annonce(gagne ? "Victoire !" : "Perdu… la revanche ?");
  p.duree_s = Math.round((performance.now() - debut) / 1000); p.finie = true;
  await attends(4);
  $("#fin h1").textContent = gagne ? "Victoire !" : "Tout grillé…";
  $("#fin .bilan").textContent = `La bombe a changé ${p.passes} fois de pattes en ${Math.floor(p.duree_s / 60)} min ${String(p.duree_s % 60).padStart(2, "0")} s.`;
  $("#fin").hidden = false;
}
const lance = () => partie().catch(e => { console.error(e); $("#go").disabled = false; $("#go").textContent = "Ça a coincé, réessaie"; $("#debut").hidden = false; });
$("#go").addEventListener("click", lance); $("#encore").addEventListener("click", lance);
$("#regler").addEventListener("click", () => { $("#fin").hidden = true; $("#debut").hidden = false; });
window.__son = son.journal;
