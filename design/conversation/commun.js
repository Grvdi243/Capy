// « La conversation », avec l'animal qu'on a choisi : ses films, le panneau, les questions, les exercices et le déroulé.
// Repris de ../connaitre/commun.js (les cinq maquettes).
import * as son from './sons.js'
import { creeFx } from './fx.js'
import { DRAPEAUX, LANGUES, MORCEAUX, RENCONTRE, TETES } from './donnees.js'
import { commence, suivant } from './niveau.js'
import * as T from './textes.js'

export { son, LANGUES }
export const doux = son.doux, OUT = 'cubic-bezier(.2,.8,.2,1)', RESSORT = 'cubic-bezier(.34,1.56,.64,1)'
export const PETALES = ['#ffcf70', '#8ccaf8', '#f8bda0', '#ffe39b', '#244c78']
// Une maquette quittée ne finit pas ses attentes : tout ce qui suit s'arrête là
let tour = 0
export const quitte = () => { tour++; son.taisToi() }
export const nouveau = () => ++tour
export const attends = ms => { const moi = tour; return new Promise(ok => setTimeout(() => moi === tour && ok(), ms)) }
export const fr = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
export const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined) e.textContent = fr(texte); return e }
export const bouton = (classe, texte, fait) => { const b = el('button', classe, texte); b.type = 'button'; b.onclick = fait; return b }
export const drapeau = (k, t) => `<svg class="drapeau" width="${t}" height="${t}" viewBox="0 0 32 32" aria-hidden="true">${DRAPEAUX[k]}</svg>`
const HP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
export const hautParleur = (voix, t) => { const b = bouton('hp', undefined, e => { e.stopPropagation(); son.dis(voix, 1.5) }); b.innerHTML = HP; b.setAttribute('aria-label', `Écouter ${t}`); return b }
export const anime = (e, pas, o) => e.animate(doux ? [{ opacity: pas[0].opacity ?? 1 }, { opacity: pas.at(-1).opacity ?? 1 }] : pas, { duration: 260, easing: OUT, fill: 'backwards', ...o }).finished.catch(() => {})
export const arrive = (e, delay = 0) => anime(e, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay })
export const surgit = (e, delay = 0) => anime(e, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay, easing: RESSORT })
export const centre = (e, dans) => { const a = dans.getBoundingClientRect(), b = e.getBoundingClientRect(); return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2 } }
export function vient(e, avant, ms = 420) {
  const b = e.getBoundingClientRect(), dx = avant.left + avant.width / 2 - b.left - b.width / 2, dy = avant.top + avant.height / 2 - b.top - b.height / 2
  return doux ? anime(e, [{ opacity: 0 }, { opacity: 1 }]) : e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.3,.9,.25,1)' }).finished.catch(() => {})
}
// Un bond : en cloche, il se tasse à l'arrivée. a et b : translations, en px
export function bondit(e, a, b, ms = 620, haut = 70) {
  e.style.transform = `translate(${b.x}px,${b.y}px)`; if (doux) return Promise.resolve()
  const n = 20, pas = Array.from({ length: n + 1 }, (_, i) => { const k = i / n, s = k * k * (3 - 2 * k); return { transform: `translate(${a.x + (b.x - a.x) * s}px,${a.y + (b.y - a.y) * s - haut * 4 * s * (1 - s)}px) scale(${1 - .06 * Math.sin(Math.PI * k)},${1 + .08 * Math.sin(Math.PI * k)})` } })
  return e.animate(pas, { duration: ms, easing: 'linear' }).finished.then(() => e.animate([{ transform: `translate(${b.x}px,${b.y}px) scale(1.08,.9)` }, { transform: `translate(${b.x}px,${b.y}px)` }], { duration: 300, easing: RESSORT })).catch(() => {})
}

// ---------- L'animal : deux lecteurs du même film, l'un joue, l'autre attend sur le morceau suivant ----------
const films = {}
// Gardé en mémoire pour sauter d'un morceau à l'autre sans attendre. Un navigateur qui refuse de le lire ainsi : le fichier en direct
const lisible = u => new Promise(ok => { const v = document.createElement('video'); v.muted = true; v.preload = 'metadata'; v.onloadedmetadata = () => ok(true); v.onerror = () => ok(false); setTimeout(() => ok(true), 1500); v.src = u; v.load() })
const film = src => films[src] ??= fetch(src).then(r => r.blob()).then(async b => { const u = URL.createObjectURL(b); return await lisible(u) ? u : (URL.revokeObjectURL(u), src) }).catch(() => src)
const SUITE = { dort: 'dort', gamelle: 'faim', faim: 'faim', ditfaim: 'faim', non: 'faim', vacalin: 'calin', calin: 'calin' } // sinon : il attend
// look : chat-gris… ; nom : essai (il pose ses questions) ou rencontre (il dort, il est chez lui)
export function animal(boite, look, nom, depart = 'attend') {
  const M = nom === 'rencontre' ? RENCONTRE : MORCEAUX, repos = nom === 'rencontre' ? n => SUITE[n] ?? 'attend' : () => 'attend'
  boite.innerHTML = `<img src="film/${look}-${nom === 'essai' ? 'essai' : depart === 'dort' ? 'rencontre' : 'debout'}.webp" alt=""><video muted playsinline></video><video muted playsinline></video>`
  const v = [...boite.querySelectorAll('video')]; let ici = 0, fin = 0, demande = 0, vit = true, quoi = depart, fini = () => {}
  const pret = x => new Promise(ok => { if (!x.seeking && x.readyState > 1) return ok(); x.addEventListener('seeked', () => ok(), { once: true }); setTimeout(ok, 700) })
  // Rend quand le morceau est fini (ou remplacé)
  async function joue(n, forcer) {
    if (doux && !forcer && n !== 'dort' && nom !== 'rencontre') return
    const moi = ++demande, x = v[1 - ici], [a, b] = M[n]
    if (Math.abs(x.currentTime - a - .01) > .02) x.currentTime = a + .01
    await pret(x); if (moi !== demande || !vit) return
    try { await x.play() } catch { return } // économie d'énergie : l'image reste, la suite marche
    if (moi !== demande || !vit) { x.pause(); return }
    fini(); quoi = n; fin = b; x.dataset.la = ''; delete v[ici].dataset.la; const vieux = v[ici]; ici = 1 - ici
    vieux.pause(); vieux.currentTime = M[repos(n)][0] + .01
    return new Promise(ok => { fini = ok })
  }
  const suit = () => { if (!vit) return; const x = v[ici]; if (fin && x.currentTime >= fin - .05) { x.pause(); fin = 0; fini(); joue(repos(quoi), true) } requestAnimationFrame(suit) }
  for (const x of v) x.muted = true
  const charge = film(`film/${look}-${nom}.mp4`).then(async u => { if (!vit) return; for (const x of v) { x.src = u; x.load() } suit(); joue(depart, true) })
  return { charge, arrete() { vit = false; for (const x of v) { x.pause(); x.removeAttribute('src'); x.load() } }, joue: async q => { await charge; return joue(q) }, get quoi() { return quoi }, etat: () => v.map(x => ({ la: 'la' in x.dataset, t: +x.currentTime.toFixed(1), joue: !x.paused })) }
}
export const precharge = (look, nom) => film(`film/${look}-${nom}.mp4`)
// Un seul animal en mémoire : les films des autres sont rendus
export function oublie(sauf) { for (const k of Object.keys(films)) if (!k.includes(`/${sauf}-`)) { films[k].then(u => u.startsWith('blob:') && URL.revokeObjectURL(u)); delete films[k] } }
// Où est le haut de sa tête dans le film de la rencontre, selon la part cachée en haut (object-position)
export function tete(ecran, look, cadre, quoi = 'attend') { const [x, y] = TETES[look][quoi] ?? TETES[look].attend, l = ecran.clientWidth, h = ecran.clientHeight, e = Math.max(l / 1200, h / 2592); return { x: l / 2 + (x - .5) * 1200 * e, y: y * 2592 * e - (2592 * e - h) * cadre, t: 1200 * e } }

// ---------- Le déroulé ----------
export async function deroule(M, ecran, look, sortie) {
  const moi = ++tour; ecran.className = 'm-conversation'; ecran.replaceChildren()
  const F = T.QUI[look], D = M.decor(ecran, look), panneau = el('section', 'panneau'), canvas = el('canvas', 'fx'), retour = bouton('retour', undefined, () => sortie())
  retour.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'; retour.setAttribute('aria-label', 'Choisir un autre animal')
  ecran.append(D.el, panneau, canvas, retour); const fx = creeFx(canvas)
  const mesure = new ResizeObserver(() => { const e = panneau.querySelector('.etape:not([data-part])'); if (e) panneau.style.height = `${e.offsetHeight}px` })
  D.pret?.()
  function etape(...dedans) {
    const avant = panneau.querySelector('.etape:not([data-part])'), e = el('div', 'etape'); e.append(...dedans.filter(Boolean)); panneau.append(e); mesure.disconnect(); mesure.observe(e); panneau.style.height = `${e.offsetHeight}px`
    if (avant) { avant.dataset.part = 1; avant.inert = true; anime(avant, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(8px)' }], { duration: 120, fill: 'forwards' }).then(() => avant.remove()) }
    ;[...e.children].forEach((x, i) => anime(x, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { delay: avant ? 90 + i * 45 : 0, duration: 300 })); return e
  }
  const eclat = (b, n = 12) => { const c = centre(b, ecran); fx.eclate(c.x, c.y, { n, couleurs: PETALES, force: 260, g: 260, taille: [6, 12], vie: .9 }) }
  const carillon = n => [0, 4, 7, 12].forEach((d, i) => son.note(60 + n + d, { t: i * .055, vol: .14, dur: 1.4, timbre: 'verre' }))
  // Il parle, on a le temps de lire ; un toucher passe à la suite
  const dit = async (texte, humeur = 'parle', lire = true) => { await D.dit(fr(texte).replace(/-(tu|moi)(?!\p{L})/gu, '-\u2060$1'), humeur); if (lire) await Promise.race([attends(750 + texte.length * 34), new Promise(ok => setTimeout(() => ecran.addEventListener('pointerdown', () => moi === tour && ok(), { once: true }), 350))]) }
  // Une question : des réponses à toucher. Rend [la réponse, son bouton]
  const choisis = (choix, { classe = '', note, contenu } = {}) => new Promise(ok => {
    const l = el('div', `reponses ${classe}`); l.dataset.n = choix.length
    for (const c of choix) { const b = bouton('', contenu ? undefined : c[1], () => { if (l.dataset.pris) return; l.dataset.pris = 1; b.dataset.pris = 1; son.joue('tap', { volume: .4 }); son.vibre(12); setTimeout(() => moi === tour && ok([c, b]), 220) }); if (contenu) contenu(b, c); b.dataset.id = c[0]; l.append(b) }
    etape(l, note ? el('p', 'petit', note) : null)
  })
  const S = { look, langue: 'espagnol', prenom: '', depart: 0, touches: 0 }

  // 1. La langue ; il dit aussitôt son premier mot, avec son sens : ce n'est pas un exercice
  D.question?.('langue', S); dit(T.ACCUEIL, 'parle', false)
  let [c, b] = await choisis(['lingala', 'espagnol', 'anglais'].map(k => [k, k[0].toUpperCase() + k.slice(1)]), { classe: 'langues', contenu: (x, [k, nom]) => { x.innerHTML = `${drapeau(k, 46)}<span>${nom}</span>` } })
  S.langue = c[0]; const L = LANGUES[S.langue]; son.prepare(['good', 'bad', 'tile', 'zip', 'streak', 'lesson_win', `hello_${F.son}`]); son.joue(`hello_${F.son}`, { volume: .5 })
  son.prepare(['salut', 'faim', 'bien', 'secret'].map(m => `${S.langue}-${m}-petit`))
  await D.repond?.('langue', c[1], b, S); setTimeout(() => moi === tour && son.dis(`${S.langue}-salut-petit`, 1.6), 250); await dit(T.LANGUE[S.langue], 'fete')

  // 2. Faire connaissance, en français
const ecris = (id, vide, ok) => new Promise(rends => {
    const f = el('form', 'forme'), i = el('input'), v = bouton('btn', ok); i.id = id; i.placeholder = vide; i.maxLength = 20; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.setAttribute('aria-label', vide); v.type = 'submit'; v.disabled = true
    i.oninput = () => { v.disabled = !i.value.trim() }; f.onsubmit = e => { e.preventDefault(); const x = i.value.trim().replace(/\s+/g, ' '); if (!x || f.inert) return; f.inert = true; i.blur(); scrollTo(0, 0); son.joue('tap', { volume: .4 }); rends([x, i]) }; f.append(i, v); etape(f)
  })
  D.question?.('nom', S); dit(T.NOM[0], 'doute', false); [S.nom, b] = await ecris('nom', 'Son nom', 'Je le baptise'); await D.repond?.('nom', S.nom, b, S)
  setTimeout(() => moi === tour && son.joue(`hello_${F.son}`, { volume: .6 }), 200); eclat(D.el, 26); await dit(T.NOM[1](S.nom), 'fete')
  D.question?.('prenom', S); dit(T.PRENOM[0], 'parle', false); [S.prenom, b] = await ecris('prenom', 'Ton prénom', "C'est moi")
  await D.repond?.('prenom', S.prenom, b, S); await dit(T.PRENOM[1](S.prenom), 'fete')
  D.question?.('pourquoi', S); dit(T.POURQUOI.q(S.prenom, S.langue), 'parle', false)
  ;[c, b] = await choisis(T.POURQUOI.choix); S.pourquoi = c[0]; S.pourquoiMot = c[2]; await D.repond?.('pourquoi', c[1], b, S)
  const [relance, suite] = T.REBOND[S.pourquoi]; dit(relance, 'fete', false); D.question?.('suite', S)
  ;[c, b] = await choisis(suite); S.suite = c[0]; S.raison = c[3]; await D.repond?.('suite', c[1], b, S); await dit(typeof c[2] === 'function' ? c[2](F) : c[2])
  for (;;) {
    D.question?.('age', S); dit(T.AGE.q, 'parle', false); [c, b] = await choisis(T.AGE.choix, { note: T.AGE.pourquoi }); S.age = c[2]
    if (c[0] !== 'enfant') break
    dit("Je t'attends avec un parent ! C'est à un adulte de créer ton compte.", 'doute', false); await choisis([['ok', 'Changer ma réponse']])
  }
  await D.repond?.('age', c[1], b, S); await dit(T.AGE.dit[c[0]])
  D.question?.('niveau', S); dit(M.niveauDit?.(S) ?? T.NIVEAU.q(S.langue), 'parle', false)
  if (M.niveau) { ;[c, b] = await choisis(M.niveau.choix(L), M.niveau.options(L)); S.niveau = c[0]; S.depart = c[3] ?? 0; S.niveauMot = c[2] } else { ;[c, b] = await choisis(T.NIVEAU.choix); S.niveau = c[0]; S.niveauMot = c[2]; S.depart = c[0] === 'debrouille' ? 3 : 0 }
  await D.repond?.('niveau', c[1], b, S); await dit(T.NIVEAU.dit[S.niveau], S.niveau === 'debut' ? 'fete' : 'parle')

  // 3. Le compte, demandé par lui : il ne veut pas nous oublier. Deux petites questions, chacune sa bulle
  const donne = (id, nom, valeur, ok, type) => new Promise(rends => { const f = el('form', 'forme'), l = el('label', 'nomme', nom), i = el('input'), v = bouton('btn', ok); i.id = id; i.type = type; i.value = valeur; i.readOnly = true; l.append(i); v.type = 'submit'
    f.onsubmit = e => { e.preventDefault(); if (f.inert) return; f.inert = true; son.joue('tap', { volume: .4 }); rends([valeur, i]) }; f.append(l, v, el('p', 'petit', "Maquette : la case est déjà remplie, rien n'est envoyé.")); etape(f) })
  const adresse = `${S.prenom.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase() || 'toi'}@exemple.com`
  D.question?.('email', S); dit(T.EMAIL[0](S.prenom), 'doute', false); [c, b] = await donne('email', 'Ton email', adresse, 'Écris-moi là', 'email')
  await D.repond?.('email', c, b, S); await dit(T.EMAIL[1], 'fete')
  D.question?.('secret', S); dit(T.SECRET[0], 'parle', false); [c, b] = await donne('motdepasse', 'Ton mot de passe', 'soleil2026', "C'est notre secret", 'password')
  await D.repond?.('secret', '••••••••••', b, S); son.joue('streak', { volume: .5 }); await dit(T.SECRET[1], 'doute')

  // 4. Le test : proposé, jamais à quelqu'un qui débute
  const liste = L[M.liste ?? 'echelle'], rep = []; S.total = liste.length
  if (S.niveau !== 'debut') {
    if (M.liste) S.depart = S.niveau === 'debrouille' ? 2 : 0
    dit(T.PROPOSE, 'parle', false); [c] = await choisis([['oui', 'Je te montre'], ['non', 'Non, on part du début']], { classe: 'colonne' })
    if (c[0] === 'oui') {
      await D.debutTest?.(S, liste); let bons = 0, rates = 0
      for (let i; (i = suivant(rep, S.depart, liste.length)) != null;) {
        const x = liste[i]; son.prepare([x.voix]); D.avant?.(x, i, S); dit(x.quoi ?? T.CONSIGNE[x.sorte], 'parle', false)
        const r = await exercice(x); if (r.stop) break
        rep.push({ i, ok: r.ok }); if (r.ok) { son.joue('good', { volume: .35 }); carillon(Math.min(7, bons)); eclat(r.b) } else son.joue('bad', { volume: .28 })
        const effet = D.exo?.(x, i, r.ok, r.b, S, commence(rep, liste.map(y => y.lecon), L.lecons.length))
        await dit(r.ok ? T.JUSTE[bons++ % T.JUSTE.length] : T.RATE[rates++ % T.RATE.length], r.ok ? 'parle' : 'doute', false)
        await Promise.all([effet, attends(r.ok ? 950 : 1700)]); await son.finVoix(); if (moi !== tour) return
      }
    }
  }

  // 5. Ce qu'il a compris de toi
  const n = commence(rep, liste.map(x => x.lecon), L.lecons.length); S.lecon = n; S.rep = rep
  const theme = L.themes[S.pourquoi].find(k => k > n); await D.fin?.(n, S, L)
  son.joue('lesson_win', { volume: .6 }); dit(T.FIN(S.prenom, n), 'fete', false); eclat(D.el, 34)
  const fiche = el('div', 'plan'); fiche.append(el('p', 'souvenir', `Tu apprends ${T.DE[S.langue]} ${S.raison}.`))
  const ligne = (k, titre, sorte) => { const d = el('div', sorte); d.append(el('b', '', titre), el('small', '', k)); return d }
  fiche.append(ligne(`On commence ici : leçon ${n}`, L.lecons[n - 1].titre, 'ici')); if (theme) fiche.append(ligne('Choisie pour toi, juste après', L.lecons[theme - 1].titre, 'pour'))
  if (n > 1) fiche.append(el('p', 'petit', "Les leçons d'avant restent ouvertes, si tu veux les revoir."))
  await new Promise(ok => etape(fiche, bouton('btn', "C'est parti !", () => { son.joue('tap', { volume: .4 }); ok() })))
  sortie(true, S)

  // ---------- Un exercice : un seul essai, et le droit de ne pas savoir ----------
  function exercice(x) {
    return new Promise(ok => {
      let fini = false; const rends = r => { setTimeout(() => moi === tour && ok(r), r.ok ? 120 : 60) }
      const sais = el('div', 'sais-pas'); const passe = bouton('discret', 'Je ne sais pas', () => conclut(null, false)), arret = bouton('discret', "On s'arrête là", () => { if (!fini) { fini = true; ok({ stop: true }) } }); sais.append(passe); if (rep.length) sais.append(arret)
      let l, montre
      const conclut = (b, juste) => { if (fini) return; fini = true; montre(b, juste); rends({ ok: juste, b: b ?? l }) }
      if (x.sorte === 'b') {
        const cahier = el('div', 'ligne'), reserve = el('div', 'reserve'), v = bouton('btn', "C'est ma réponse", () => {
          const mots = [...cahier.children].map(t => t.textContent), net = s => s.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, '').replace(/\s+/g, ' ').trim(); conclut(cahier, [x.t, ...x.alt].some(t => net(t) === net(mots.join(' ')))) }); v.disabled = true; l = cahier
        for (const m of x.tuiles) { const place = el('span', 'place'), t = bouton('tuile', m, () => { if (fini) return; const avant = t.getBoundingClientRect(); (t.parentNode === cahier ? place : cahier).append(t); vient(t, avant, 260); son.joue('tile', { volume: .4 }); v.disabled = cahier.children.length < 2 }); place.append(t); reserve.append(place) }
        montre = (b, juste) => { cahier.dataset.etat = juste ? 'juste' : 'faux'; reserve.dataset.fini = 1; v.disabled = true; if (!juste) { const r = el('p', 'corrige', x.t); reserve.replaceChildren(r); arrive(r) } son.dis(x.voix, 1.5) }
        etape(el('p', 'dire', `« ${x.tr} »`), cahier, reserve, v, sais); for (const p of reserve.children) p.style.cssText = `width:${p.offsetWidth}px;height:${p.offsetHeight}px`
        return
      }
      l = el('div', 'choix')
      for (const t of x.choix) l.append(bouton('', t, function () { conclut(this, t === x.bon) }))
      montre = (b, juste) => { l.dataset.fini = 1; for (const o of l.children) if (o.textContent === fr(x.bon)) o.dataset.juste = 1; else if (o === b) o.dataset.faux = 1; else o.dataset.reste = 1; if (x.sorte === 'd') son.dis(x.voix, 1.5) }
      if (x.sorte === 'c') { const p = el('div', 'phrase-dite'); p.append(el('b', '', x.t), hautParleur(x.voix, x.t)); etape(p, l, sais); setTimeout(() => moi === tour && !fini && son.dis(x.voix, 1.5), 650) }
      else etape(x.quoi ? null : el('p', 'dire', `« ${x.tr} »`), l, sais)
    })
  }
}
