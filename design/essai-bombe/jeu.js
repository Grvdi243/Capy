// Essai jetable : le déroulé d'une partie de Bombe contre un adversaire simulé.
import "@fontsource/young-serif/400.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "../../src/styles/global.css";
import { COMPAGNONS } from "../../js/compagnons.js";
import { pioche } from "./questions.js";
import { creeScene } from "./scene.js";
import * as son from "./sons.js";
import { centre, FETE, jaillit } from "./fx.js";

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const url = new URLSearchParams(location.search), auto = url.has("auto"), rate = url.has("rate");
const attends = s => new Promise(r => setTimeout(r, s * 1000)), hasard = a => a[Math.floor(Math.random() * a.length)];
const pan = i => (i ? .5 : -.5);

// ---------- Réglages ----------
const reglages = { langue: "espagnol", base: "10", look: "renard-roux", ...JSON.parse(localStorage.getItem("essai_bombe2") ?? "{}") };
const peins = () => $$(".groupe").forEach(g => g.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", reglages[g.dataset.cle] === b.dataset.v)));
$$(".groupe").forEach(g => g.addEventListener("click", e => { if (e.target.dataset.v) { reglages[g.dataset.cle] = e.target.dataset.v; localStorage.setItem("essai_bombe2", JSON.stringify(reglages)); peins(); } }));
peins();

// ---------- Affichage ----------
const boite = $("#scene");
const relance = (sel, texte) => { const e = $(sel); if (texte) e.textContent = texte; e.classList.remove("oui"); void e.offsetWidth; e.classList.add("oui"); };
// Seulement sur les deux voiles : posé sur toute la page à chaque image, tout se redessinait (scène 3D absente sous WebKit)
const voiles = d => { window.__danger = d; $(".nuit").style.opacity = d * .5; $(".rouge").style.opacity = d; };
const annonce = t => { $(".annonce").innerHTML = ""; if (t) { const b = document.createElement("b"); b.textContent = t; $(".annonce").append(b); } };
const vies = p => $$(".joueur").forEach((j, i) => { j.classList.toggle("actif", p.porteur === i); j.querySelectorAll(".vie").forEach((v, k) => v.classList.toggle("perdue", k >= p.vies[i])); });
function mecheAffichee(p, duree, reste) {
  // Elle glisse au lieu de rétrécir : changer sa largeur à chaque image faisait disparaître la scène 3D sous WebKit
  $(".corde").style.transform = `translateX(${(100 * reste) / p.base - 100}%)`; $(".corde").style.opacity = reste > 0 ? 1 : 0;
  const s = String(Math.ceil(reste)); if ($(".sec").textContent !== s) $(".sec").textContent = s; $(".meche").classList.toggle("chaud", reste > 0 && reste <= 5);
}
function montre(q, moi) {
  $(".consigne").textContent = moi ? "À toi ! Ça veut dire quoi ?" : "Au tour du robot…";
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
    let feu = 0, reste = duree, avant = performance.now(), tic = 0, tac = 0, coeur = .4, clos = false;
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
    if (!moi) joueSeul(url.has("gagne") ? 0 : Math.max(.6, .84 - p.tours * .008 - (duree < 8 ? .08 : 0)), Math.random() < .22);
    else {
      boutons.forEach(b => b.addEventListener("pointerdown", () => repond(b)));
      if (auto) joueSeul(rate ? 0 : .7, Math.random() < .3);
    }
    const image = () => {
      if (clos) return;
      const n = performance.now(), dt = Math.min(.1, (n - avant) / 1000); avant = n; reste -= dt; // l'app en arrière-plan ne fait pas brûler la mèche
      const danger = Math.min(1, Math.max(0, 1 - reste / Math.min(9, duree * .9)));
      mecheAffichee(p, duree, Math.max(0, reste)); voiles(danger);
      if ((feu -= dt) <= 0) { feu = .07 - .045 * danger; jaillit(...centre($(".corde i")), { n: 1 + Math.round(3 * danger), v: [60, 200 + 160 * danger], vie: [.2, .5], angle: -.6, ouvre: 1.4 }); }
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
  voiles(0); p.serie = [0, 0]; p.enfle = 0;
  $$(".choix button").forEach(b => { if (b.textContent === q.reponse) b.classList.add("juste"); });
  if (resultat === "faux") {            // tout s'arrête, on croit qu'elle s'est éteinte… une fois sur deux, on attend trop longtemps
    son.silence(true); son.joue(blague % 2 ? "pschit" : "scratch"); scene.regard(true); scene.bulle(i, "question", 1.2);
    if (blague++ % 2) { son.joue("grillon", { dans: .75 }); await attends(1.6); } else await attends(.6);
  }
  $(".meche").classList.remove("chaud"); mecheAffichee(p, 0, 0);
  scene.explose(i, [1, .62, .32, 0][p.vies[i]]);
  son.boum(i ? 1 : -1, moi); son.doses({ danger: 0, cote: 0, allumee: false });
  son.joue("lampes", { dans: .3, vol: .8 }); son.joue("rallume", { dans: 1.5, vol: .8 }); relance("#app"); 
  const [bx, by] = scene.ecran(); jaillit(bx, by, { n: 90, v: [200, 1100], vie: [.4, 1.1], t: [2, 5] }); jaillit(bx, by, { n: 45, forme: "braise", couleurs: ["#ff7a1f", "#ffc247", "#ff3a14"], v: [80, 620], vie: [1.2, 2.8], poids: 240, t: [1.2, 3] });
  relance(".eclair"); relance(".cri"); if (moi) { relance(".suie"); navigator.vibrate?.([120, 40, 260]); }
  vies(p);
  const a = COMPAGNONS[p.looks[i]].famille, b = COMPAGNONS[p.looks[1 - i]].famille;
  son.joue("ooh", { vol: .8, dans: .25 }); son.joue("toux", { dans: 1.75, vol: .9, pan: pan(i) });
  if (Math.random() < .35) son.joue("fahh", { dans: 1.2 }); else son.joue(`stranger_${a}`, { dans: 1.15, rate: 1.15, pan: pan(i) });
  son.joue(hasard(["laugh_1", "laugh_2", "laugh_3", "laugh_4"]), { dans: 1.7, pan: pan(1 - i) }); son.joue("rires", { dans: 1.8, vol: .7 });
  setTimeout(() => scene.bulle(1 - i, "haha", 1.6), 1700);
  const s = p.duree(i);
  $(".consigne").textContent = `C'était : ${q.reponse}`;
  await attends(1.2);
  annonce(p.vies[i] ? `${moi ? "Ta mèche" : "Sa mèche"} n'a plus que ${s} secondes` : "Et de trois !");
  son.silence(false);
  await attends(1.7);
  annonce(b && "");
}

// ---------- La partie ----------
let scene = null, moqueries = 0;
async function partie() {
  clearInterval(moqueries);
  const go = [$("#go"), $("#encore")]; go.forEach(b => { b.disabled = true; }); $("#go").textContent = "On allume la mèche…";
  const looks = [reglages.look, hasard(Object.keys(COMPAGNONS).filter(l => COMPAGNONS[l].famille !== COMPAGNONS[reglages.look].famille))];
  // Un son qui ne se charge pas ne bloque jamais la partie
  const pretSon = url.has("muet") ? null : Promise.race([son.demarre().catch(e => console.warn("son", e)), attends(8)]);
  scene?.ferme(); scene = await creeScene(boite, looks); await pretSon;
  go.forEach(b => { b.disabled = false; }); $("#go").textContent = "C'est parti !";
  $("#debut").hidden = $("#fin").hidden = true; $(".meche").style.visibility = "";

  const debut = performance.now(), base = +reglages.base;
  const p = { base, looks, vies: [3, 3], porteur: -1, tours: 0, passes: 0, use: 0, serie: [0, 0], enfle: 0,
    // Chaque explosion coûte un tiers de la mèche ; dès le 7e tour, elle raccourcit aussi d'une seconde tous les deux tours, pour les deux
    duree: i => Math.max(2, Math.round(base * p.vies[i] / 3) - p.use) };
  window.__partie = p; window.__scene = scene;
  const langues = [reglages.langue, reglages.langue === "espagnol" ? "lingala" : "espagnol"], questions = langues.map(pioche);
  vies(p); mecheAffichee(p, base, base); $(".question").textContent = $(".consigne").textContent = ""; $(".choix").replaceChildren();
  son.silence(false); son.doses({ danger: 0, cote: 0, allumee: false, attente: true });

  annonce("Qui commence ?"); son.joue("projo"); son.joue("tambour", { vol: .8, dans: .25 });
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
    if (p.tours >= 7 && p.tours % 2) p.use++;
    const juste = r === "juste";
    if (juste) {
      p.passes++; p.serie[i]++; scene.grossit(++p.enfle); const limite = +$(".sec").textContent <= 3; // sauvé de justesse : la foule respire
      const b = $(".choix .juste"); if (b) jaillit(...centre(b), { n: 34, forme: "confetti", couleurs: FETE, v: [160, 620], vie: [.6, 1.2], t: [3, 6], poids: 900, ouvre: 1.2 });
      scene.bravo(i); if (p.serie[i] > 1) { $(".serie").textContent = p.serie[i] > 3 ? "En feu !" : `Série de ${p.serie[i]}`; relance(".serie"); son.joue("serie", { rate: .9 + .1 * Math.min(6, p.serie[i]), vol: .8, pan: pan(i) }); }
      son.joue("good"); if (limite) { son.joue("ouf", { dans: .15 }); annonce("Ouf, de justesse !"); }
      voiles(0); son.doses({ danger: 0, cote: 0, allumee: true });
      await attends(.16);
    } else { await explose(p, scene, r, q); if (!p.vies[i]) break; }
    p.porteur = 1 - i; vies(p);
    son.joue("lance", { pan: pan(i) * .3, rate: .95 + Math.random() * .2 }); son.joue("passage", { vol: .7, pan: pan(1 - i) * .4 });
    if (p.tours === 7) annonce("Ça s'accélère !");
    await scene.passe(1 - i, { tours: juste ? 1 : 2 });
    recoit(1 - i);
  }

  // Le final : le noir, puis une seule lumière sur le gagnant, qui nargue le perdant
  const gagne = p.vies[0] > 0, roi = gagne ? 0 : 1, voix = COMPAGNONS[looks[roi]].famille, triste = COMPAGNONS[looks[1 - roi]].famille;
  p.porteur = -1; annonce(""); $(".consigne").textContent = $(".question").textContent = ""; $(".choix").replaceChildren();
  p.duree_s = Math.round((performance.now() - debut) / 1000);
  $(".meche").style.visibility = "hidden"; scene.fin(roi); son.doses({ danger: 0, cote: 0, allumee: false }); $$(".joueur").forEach((j, k) => j.classList.toggle("actif", k === roi));
  $("#fin h1").textContent = gagne ? "Victoire !" : "Le robot te nargue !";
  $("#fin .bilan").textContent = `${p.passes} passage${p.passes > 1 ? "s" : ""} en ${Math.floor(p.duree_s / 60)} min ${String(p.duree_s % 60).padStart(2, "0")} s`;
  $("#encore").textContent = gagne ? "Rejouer" : "Prendre ma revanche"; $("#nargue").hidden = !gagne;
  son.joue("tambour", { vol: .7, rate: 1.5 });
  await attends(.95);
  son.joue("projo", { vol: 1.2, pan: pan(roi) }); son.joue("fete", { dans: .15 }); son.joue(gagne ? "duel_win" : "duel_lose", { dans: .1 }); son.joue("joie", { dans: .4, vol: .7 });
  for (let k = 0; k < (gagne ? 6 : 2); k++) setTimeout(() => jaillit(k % 2 ? innerWidth : 0, innerHeight * .55, { n: 45, forme: "confetti", couleurs: FETE, v: [380, 980], vie: [1.6, 3], t: [4, 8], poids: 620, angle: k % 2 ? -2.1 : -1.05, ouvre: .45 }), k * 330);
  await attends(1.7);
  p.finie = true; $("#fin").hidden = false;
  let fois = 0;
  const nargue = bruit => {
    const sorte = ["rire", "derriere", "toupie"][fois++ % 3]; scene.nargue(sorte); if (!bruit) return;
    son.joue(sorte === "rire" ? hasard(["laugh_1", "laugh_2", "laugh_3", "laugh_4"]) : sorte === "derriere" ? `hello_${voix}` : "serie", { pan: pan(roi), rate: sorte === "derriere" ? 1.2 : 1 });
    if (sorte === "derriere") for (const d of [.45, .9, 1.35]) son.joue("attrape", { dans: d, vol: .6, pan: pan(roi), rate: 1.1 });
    son.joue("rires", { dans: .6, vol: .45 }); son.joue(`whimper_${triste}`, { dans: 1.5, vol: .7, pan: pan(1 - roi) });
  };
  nargue(true);
  // Trois moqueries avec le son, puis en silence : drôle, pas lassant. Le gagnant peut en remettre une couche.
  clearInterval(moqueries); moqueries = setInterval(() => nargue(fois < 3), 3600);
  $("#nargue").onclick = () => { clearInterval(moqueries); nargue(true); moqueries = setInterval(() => nargue(false), 3600); };
}
const lance = () => partie().catch(e => { console.error(e); $("#go").disabled = false; $("#go").textContent = "Ça a coincé, réessaie"; $("#debut").hidden = false; });
$("#go").addEventListener("click", lance); $("#encore").addEventListener("click", lance);
$("#regler").addEventListener("click", () => { $("#fin").hidden = true; $("#debut").hidden = false; });
window.__son = son.journal;
