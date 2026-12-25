// Le déroulé commun aux cinq maquettes : accueil (4 questions, un plan), mini-leçon (6 exercices), fête, puis « faire mieux ».
// Chaque maquette ne décrit que sa mise en scène (scenes.js).
import * as son from './sons.js'
import { creeFx } from './fx.js'
import { creeRenard, chargeRenard } from './animal.js'
import { NOM, QUESTIONS, EXOS, ordre, NOTE_AVANT } from './contenu.js'

export const attends = ms => new Promise(r => setTimeout(r, ms))
const REPOS = 800 // silence avant la question suivante, une fois l'animation et la voix finies
const lecture = t => 1100 + t.length * 42 // le temps de lire une réponse de l'animal, en ms
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
const HP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.500 9.500z" class="plein"/><path class="onde" d="M15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/></svg>'
const COCHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19 7"/></svg>'
const sonMot = m => `m-${m.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}`
const melange = t => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const fr = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
export const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined) e.textContent = fr(texte); return e }

let bourse = 120, derniere = {}   // note de la dernière fois, par maquette
let reponses = { pourquoi: 0, niveau: 1, peur: 1, quand: 2 }

export async function lance(racine, Scene, depart, quitte) {
  son.reveille()
  let vivant = true
  racine.innerHTML = ''; racine.dataset.style = Scene.id; racine.dataset.phase = ''
  const scene = el('div', 'scene'), haut = el('header', 'haut'), zone = el('section', 'zone'), toile = document.createElement('canvas')
  toile.className = 'fx'
  haut.innerHTML = `<button class="rond" id="quitter" aria-label="Quitter la maquette">${X}</button><div class="progres" role="progressbar" aria-label="Progression"></div><div class="bourse"><i class="piece"></i><b></b></div><button class="rond" id="son" aria-label="Couper ou remettre le son">${HP}</button>`
  racine.append(scene, zone, haut, toile)
  const fx = creeFx(toile), renard = creeRenard(), progres = haut.querySelector('.progres'), solde = haut.querySelector('.bourse b')
  solde.textContent = bourse
  const boutonSon = haut.querySelector('#son'), marqueSon = () => { boutonSon.dataset.muet = son.muet() }
  marqueSon(); boutonSon.onclick = () => { son.silence(!son.muet()); marqueSon() }
  const ctx = {
    racine, scene, zone, haut, fx, renard, son, attends, el, reponses, vivant: () => vivant,
    get L() { return racine.clientWidth }, get H() { return racine.clientHeight },
    ici(e) { const r = racine.getBoundingClientRect(), b = e.getBoundingClientRect(); return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2, l: b.width, h: b.height } },
    secoue(force = 6, ms = 260) { if (son.doux) return; const k = [0, 1, -.8, .55, -.35, .15, 0].map((v, i) => ({ transform: `translate(${v * force}px, ${(i % 2 ? -1 : 1) * Math.abs(v) * force * .7}px)` })); scene.animate(k, { duration: ms }); zone.animate(k, { duration: ms }) },
  }
  const S = Scene.monte(ctx)
  haut.querySelector('#quitter').onclick = () => { fin(); quitte() }
  function fin() { vivant = false; son.taisToi(); S.demonte?.(); renard.fin(); fx.fin() }
  const phase = p => { racine.dataset.phase = p }
  // Le contenu du bas part vite, le suivant monte un peu plus lentement
  async function montre(...e) {
    const vieux = [...zone.children]
    if (vieux.length) { await Promise.all(vieux.map(v => v.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 120, fill: 'forwards' }).finished.catch(() => {}))); vieux.forEach(v => { v.remove(); v.getAnimations().forEach(a => a.cancel()) }) }
    zone.append(...e)
    e.forEach((v, i) => v.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }))
  }
  const bouton = (texte, classe = 'grand') => { const b = el('button', classe, texte); b.type = 'button'; return b }
  const touche = b => new Promise(ok => { b.onclick = () => { son.reveille(); son.joue('tap', { volume: .6 }); son.vibre(8); ok() } })
  function bulle(texte) { const b = el('p', 'bulle', texte); b.setAttribute('aria-live', 'polite'); return b }

  // ---------- Il te reçoit ----------
  async function accueil() {
    phase('accueil'); progres.innerHTML = ''; S.accueil()
    son.joue('hello_renard', { volume: .8, delai: .25 }); renard.joue('fier')
    const go = bouton(`Salut ${NOM} !`)
    await montre(bulle(`Moi, c’est ${NOM}. Tu prends soin de moi, et moi, je prends soin de ton espagnol.`), go)
    await touche(go); if (!vivant) return
    const notes = el('ul', 'notes'), dit = []
    for (const [i, q] of QUESTIONS.entries()) {
      renard.joue('ecoute')
      const liste = el('div', 'choix'); liste.setAttribute('role', 'group'); liste.setAttribute('aria-label', q.q)
      const boutons = q.choix.map(c => { const b = bouton(c[0], ''); liste.append(b); return b })
      const question = bulle(q.q)
      await montre(notes, question, liste)
      const n = await new Promise(ok => boutons.forEach((b, k) => { b.onclick = () => ok(k) }))
      if (!vivant) return
      reponses[q.cle] = n; son.reveille(); son.vibre(12)
      boutons.forEach((b, k) => { b.disabled = true; b.dataset.etat = k === n ? 'juste' : 'passe' })
      const li = el('li'); li.innerHTML = '<span></span>'; li.firstChild.textContent = q.choix[n][0]; li.dataset.court = q.court; notes.append(li); dit.push(li)
      renard.joue('note', 'fier')
      li.firstChild.animate([{ clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% -5% -20% 0)' }], { duration: 650, easing: 'linear' })
      S.repond(i, n, ctx.ici(boutons[n]))
      await attends(520); if (!vivant) return
      question.textContent = fr(q.choix[n][1]); question.animate([{ transform: 'scale(.94)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' })
      await attends(lecture(q.choix[n][1])); if (!vivant) return
    }
    // Le plan : ce que les réponses ont changé
    phase('plan'); renard.joue('fier'); S.plan?.()
    const plan = el('ol', 'plan')
    const ligne = (quand, quoi) => { const li = el('li'); li.append(el('b', '', quand), el('span', '', quoi)); plan.append(li) }
    ligne('Aujourd’hui', `Dire comment tu vas, ${QUESTIONS[2].choix[reponses.peur][2]}`)
    ligne('Cette semaine', QUESTIONS[0].choix[reponses.pourquoi][2])
    ligne(QUESTIONS[3].choix[reponses.quand][2], 'Trois minutes ensemble, sur ce que tu as raté')
    const oui = bouton('On y va')
    await montre(bulle('Voilà ce que j’ai prévu pour toi.'), plan, oui)
    ;[...plan.children].forEach((li, i) => { li.animate([{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 260 + i * 220, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' }); son.note(67 + i * 4, { t: .26 + i * .22, vol: .14 }) })
    await touche(oui)
  }

  // ---------- Un exercice ----------
  function exercice(cle) {
    const e = EXOS[cle], carte = el('article', 'carte'), bas = el('div', 'choix')
    carte.dataset.type = e.type
    const consigne = el('p', 'consigne', e.consigne); carte.append(consigne)
    let essais = 0, resous, auto = 0
    const fini = new Promise(ok => { resous = ok })
    const ecouter = (v, grand) => { const b = el('button', grand ? 'ecouter grand-hp' : 'ecouter'); b.type = 'button'; b.setAttribute('aria-label', 'Écouter'); b.innerHTML = HP + (grand ? `<span class="barres-son">${'<i></i>'.repeat(17)}</span>` : ''); b.onclick = async () => { b.dataset.joue = 1; const d = await son.voix(v); setTimeout(() => delete b.dataset.joue, d * 1000) }; return b }
    const gagne = async (b, apres) => { clearTimeout(auto); bas.querySelectorAll('button').forEach(c => { c.disabled = true; if (c !== b) c.dataset.etat ??= 'passe' }); b.dataset.etat = 'juste'; await apres?.(); resous({ premier: essais === 0, ou: ctx.ici(b), carte, cible: b, dit: e.bon }) }
    const perd = b => { essais++; b.disabled = true; b.dataset.etat = 'faux'; b.animate([0, -7, 6, -4, 2, 0].map(v => ({ transform: `translateX(${v}px)` })), { duration: 280 }); son.vibre([20, 40, 20]); S.faux(ctx.ici(b)); consigne.dataset.encore = 'Encore un essai' }
    if (e.type === 'ecoute') { const g = ecouter(e.voix, true); carte.append(g); auto = setTimeout(() => vivant && g.onclick(), 480) }
    if (e.type === 'choix') { const p = el('p', 'enonce', e.enonce); p.append(ecouter(e.voix)); carte.append(p) }
    if (e.type === 'trou') { const p = el('p', 'enonce'); const t = el('span', 'trou'); if (e.avant) p.append(e.avant + ' '); p.append(t); if (e.apres) p.append(' ' + e.apres); carte.append(p) }
    if (e.type === 'dialogue') { const r = el('div', 'replique elle'); r.append(el('b', '', e.qui), el('span', '', e.dit), ecouter(e.voix)); carte.append(r); auto = setTimeout(() => vivant && son.voix(e.voix), 480) }
    if (e.type === 'mots') {
      const ligne = el('div', 'ligne'), reserve = el('div', 'reserve'), ok = bouton('Vérifier'); ok.disabled = true
      const mots = e.mots.map(m => { const b = el('button', 'mot', m); b.type = 'button'; b.onclick = () => {
        const a = b.getBoundingClientRect(); (b.parentNode === ligne ? reserve : ligne).append(b); const z = b.getBoundingClientRect()
        b.animate([{ transform: `translate(${a.left - z.left}px,${a.top - z.top}px)` }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.2,.8,.2,1)' })
        son.joue('tile', { volume: .5 }); son.vibre(6); if (b.parentNode === ligne) son.dis(sonMot(m), 1.3); ok.disabled = !ligne.children.length; delete ligne.dataset.etat }; return b })
      reserve.append(...mots); carte.append(ligne); bas.className = 'choix mots'; bas.append(reserve, ok)
      ok.onclick = () => {
        const dit = [...ligne.children].map(b => b.textContent).join(' ')
        if (dit === e.juste) { ligne.dataset.etat = 'juste'; mots.forEach(m => { m.disabled = true }); son.voix(e.voix); gagne(ok) }
        else { ligne.dataset.etat = 'faux'; perd(ok); ok.disabled = false; delete ok.dataset.etat; if (essais > 1) consigne.dataset.encore = e.juste }
      }
    } else {
      const bonnes = e.bons ? Object.keys(e.bons) : [e.juste]
      for (const c of melange([...bonnes, ...e.faux])) {
        const b = bouton(c, ''); bas.append(b)
        b.onclick = () => {
          son.reveille(); if (!bonnes.includes(c)) return perd(b)
          gagne(b, async () => {
            if (e.type === 'trou') { carte.querySelector('.trou').textContent = c; carte.querySelector('.trou').dataset.plein = 1; son.voix(e.voix) }
            if (e.type === 'ecoute') carte.append(el('p', 'dit', e.dit))
            if (e.type === 'dialogue') { const [moi, elle, texte] = e.bons[c], r = el('div', 'replique moi'); r.append(el('span', '', c)); carte.append(r); const d = await son.voix(moi); await attends(d * 1000 + 180); if (!vivant) return; const s = el('div', 'replique elle'); s.append(el('span', '', texte)); carte.querySelector('.elle').remove(); carte.append(s); son.voix(elle) }
          })
        }
      }
    }
    return { noeuds: [carte, bas], fini }
  }

  // ---------- La leçon ----------
  async function lecon(cles, deja = 0) {
    phase('lecon'); S.lecon(deja)
    son.prepare(cles.flatMap(c => { const e = EXOS[c]; return [`v-${e.voix}`, ...Object.values(e.bons ?? {}).flatMap(([a, b]) => [`v-${a}`, `v-${b}`]), ...(e.mots ?? []).map(sonMot)] })) // les voix sont là avant d'en avoir besoin
    const total = 6; progres.innerHTML = '<i></i>'.repeat(total)
    const segments = [...progres.children]; for (let i = 0; i < deja; i++) segments[i].dataset.plein = 1
    let bonnes = deja, serie = 0; const ratees = []
    for (const cle of cles) {
      renard.joue('repos')
      const { noeuds, fini } = exercice(cle); await montre(...noeuds)
      const r = await fini; if (!vivant) return null
      if (r.premier) {
        segments[bonnes].dataset.plein = 1; bonnes++; serie++
        await S.juste({ ...r, n: bonnes, serie, fete: serie % 3 === 0 })
      } else { serie = 0; ratees.push(cle); son.note(64, { vol: .16 }); son.note(67, { t: .1, vol: .16 }); S.presque?.(r); await attends(700) }
      if (!vivant) return null
      await son.finVoix(); await attends(REPOS); if (!vivant) return null
    }
    return { bonnes, ratees }
  }

  // ---------- La fête, puis l'envie de faire mieux ----------
  async function fete({ bonnes, ratees }) {
    const total = 6, avant = derniere[Scene.id] ?? NOTE_AVANT, parfait = bonnes === total
    derniere[Scene.id] = bonnes
    phase('fete'); await montre()
    await S.fete({ note: bonnes, total, avant, parfait }); if (!vivant) return
    phase('fin'); fx.calme(); S.fin?.({ note: bonnes, parfait })
    const p = el('div', 'fin'), rang = (nom, n, moi) => { const l = el('div', 'rang'); l.dataset.moi = moi; const s = el('span', 'cases'); s.innerHTML = Array.from({ length: total }, (_, i) => `<i ${i < n ? 'data-plein="1"' : ''}></i>`).join(''); l.append(el('b', '', nom), s, el('em', '', String(n))); return l }
    const ecart = bonnes - avant, reste = total - bonnes
    p.append(el('h2', '', parfait ? 'Sans faute !' : ecart > 0 ? 'Tu as progressé' : bonnes >= 4 ? 'Leçon réussie' : 'On y est presque'))
    const comp = el('div', 'compare'); comp.append(rang('La dernière fois', avant, 0), rang('Aujourd’hui', bonnes, 1)); p.append(comp)
    const quand = QUESTIONS[3].choix[reponses.quand][0].toLowerCase().replace('le ', '')
    p.append(el('p', 'remarque', ratees.length ? `${EXOS[ratees[0]].rate} On y revient demain ${quand === 'à midi' ? 'midi' : quand}.` : parfait ? 'Rien à reprendre. Demain, je te prépare un peu plus dur.' : 'On garde ça pour demain.'))
    const refaire = ratees.length ? bouton(reste === 1 ? 'Plus que 1 pour le sans-faute' : `Refaire mes ${reste} erreurs`) : null
    const autre = bouton('Voir une autre maquette', refaire ? 'lien' : 'grand')
    const boutons = el('div', 'actions'); if (refaire) boutons.append(refaire); boutons.append(autre)
    const encore = bouton('Rejouer', 'lien'); if (!refaire) boutons.append(encore)
    p.append(boutons); await montre(p)
    const pleins = [...comp.querySelectorAll('[data-moi="1"] i[data-plein]')]
    pleins.forEach((c, i) => c.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 350 + i * 70, fill: 'backwards' }))
    // Les pièces rejoignent la bourse, une par une
    const b = haut.querySelector('.bourse'), vers = ctx.ici(b.firstElementChild)
    await attends(700); if (!vivant) return
    fx.vole({ x: ctx.L / 2, y: ctx.H * .5 }, vers, bonnes, { chacune: i => { bourse += 2; solde.textContent = bourse; son.note(76 + i * 2, { vol: .13, dur: .3, timbre: 'verre' }); son.vibre(7); b.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 180 }) } })
    const suite = await new Promise(ok => { if (refaire) refaire.onclick = () => ok('refaire'); autre.onclick = () => ok('autre'); encore.onclick = () => ok('encore') })
    if (!vivant) return
    son.joue('tap', { volume: .6 }); fx.vide()
    if (suite === 'autre') { fin(); quitte(); return }
    S.repart?.()
    if (suite === 'encore') return partie(0)
    const r = await lecon(ratees, bonnes); if (r) return fete(r)
  }
  async function partie() { const r = await lecon(ordre(reponses.peur)); if (r) await fete(r) }

  await chargeRenard(); if (!vivant) return fin
  son.prepare(['tap', 'tile', 'hello_renard', 'pet_renard', 'thump', 'seal', 'boing', 'streak', 'good', 'lesson_win', 'coins', 'zip', 'duel_win'])
  ;(async () => {
    if (depart === 'fin') return fete({ bonnes: 5, ratees: ['estudiante'] })
    if (depart === 'accueil') { await accueil(); if (!vivant) return }
    await partie()
  })().catch(e => { console.error(e) })
  return fin
}
export { COCHE }
