// Les cinq décors. Chacun raconte la même rencontre autrement ; ce que dit Filou et le test sont communs (commun.js).
import { anime, arrive, attends, bondit, centre, doux, el, fr, medaillon, renard, son, surgit, vient, RESSORT } from './commun.js'
import * as T from './textes.js'

const VAGUE = '<path d="M0 17C34 5 62 6 98 17S158 33 196 27S252 6 296 9S362 30.4 400 17V40H0Z"/>'
const rive = () => { const r = el('div', 'rive'); r.innerHTML = `<svg viewBox="0 0 400 40" preserveAspectRatio="none">${VAGUE}</svg>`.repeat(2); return r }
const petale = (b, l, w) => `M0 ${-b}C${w} ${-b - l * .2} ${w} ${-b - l * .85} 0 ${-b - l}C${-w} ${-b - l * .85} ${-w} ${-b - l * .2} 0 ${-b}Z`
// Une bulle qui parle, réécrite à chaque phrase
function parole(boite, classe = '') {
  const p = el('p', `parole ${classe}`); p.setAttribute('aria-live', 'polite'); boite.append(p)
  return texte => { p.textContent = texte; anime(p, [{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: RESSORT }) }
}

// ---------- 1. La conversation : des bulles, dans sa prairie ----------
const conversation = {
  id: 'conversation', nom: 'La conversation', quoi: 'Vous discutez dans sa prairie. Chaque réponse devient ta bulle.',
  decor() {
    const e = el('section', 'scene'), f = el('div', 'film'), b = el('div', 'bulles'); e.append(f, rive(), b); const r = renard(f, 'essai'); b.setAttribute('aria-live', 'polite')
    const pousse = x => { b.append(x); while (b.children.length > 2) b.firstChild.remove() }
    return { el: e, r,
      async dit(texte, humeur) { if (e.dataset.test) b.querySelector('.moi')?.remove(); const p = el('p', 'bulle', texte); if (b.lastChild?.className === 'bulle') b.lastChild.remove(); pousse(p); surgit(p); r.joue(humeur) },
      async repond(q, valeur, bouton) { const p = el('p', 'bulle moi', valeur); const avant = bouton.getBoundingClientRect(); pousse(p); await vient(p, avant, 460) },
      debutTest() { e.dataset.test = 1 },
      exo(x, i, ok) { if (ok) r.joue('fete') },
    }
  },
}

// ---------- 2. La fleur : chaque réponse ouvre un pétale, à la fin la fleur est la personne ----------
const fleur = {
  id: 'fleur', nom: 'La fleur', quoi: 'Chaque réponse ouvre un pétale autour de lui. À la fin, cette fleur, c’est toi.',
  decor() {
    const e = el('section', 'ciel'), tige = el('div', 'corolle'), m = medaillon(); let ouverts = 0
    const coeur = Array.from({ length: 5 }, (_, i) => `<g transform="rotate(${i * 72})"><path class="vide" d="${petale(48, 62, 21)}"/><path class="plein" data-c="${i}" d="${petale(48, 62, 21)}" fill="#ffcf70"/></g>`).join('')
    const tour = Array.from({ length: 9 }, (_, i) => `<g transform="rotate(${i * 40 + 20})"><path class="vide" d="${petale(92, 66, 21)}"/><path class="plein" data-t="${i}" d="${petale(92, 66, 21)}" fill="${i % 2 ? '#8ccaf8' : '#f8bda0'}"/></g>`).join('')
    tige.innerHTML = `<svg viewBox="-164 -164 328 328" aria-hidden="true"><g class="tour">${tour}</g><g class="coeur">${coeur}</g></svg>`; tige.append(m.e); e.append(tige, rive()); const dis = parole(e)
    // La réponse s'envole, et là où elle arrive le pétale s'ouvre
    async function ouvre(p, bouton) {
      const mots = bouton.classList.contains('ligne') ? [...bouton.children].map(t => t.textContent).join(' ') : bouton.value || bouton.textContent, ecran = e.parentNode, v = el('div', 'pilule', mots), a = centre(bouton, ecran); v.style.background = p.getAttribute('fill'); if (!doux) ecran.append(v)
      const g = p.previousElementSibling.getBoundingClientRect(), E = ecran.getBoundingClientRect(), x = g.left - E.left + g.width / 2, y = g.top - E.top + g.height / 2, w = v.offsetWidth / 2, h = v.offsetHeight / 2
      if (!doux) await anime(v, [{ transform: `translate(${a.x - w}px,${a.y - h}px)`, opacity: 1 }, { transform: `translate(${(a.x + x) / 2 - w}px,${Math.min(a.y, y) - h}px) scale(.8)`, opacity: 1, offset: .55 }, { transform: `translate(${x - w}px,${y - h}px) scale(.2)`, opacity: .6 }], { duration: 520, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'forwards' }); v.remove()
      p.dataset.ouvert = 1; if (!doux) p.animate([{ transform: 'scale(.1)' }, { transform: 'none' }], { duration: 560, easing: RESSORT }); e.style.setProperty('--jour', Math.min(1, ++ouverts / 10))
    }
    const ORDRE = ['prenom', 'pourquoi', 'suite', 'age', 'niveau']
    return { el: e, r: m.r, async dit(t, h) { dis(t); m.r.joue(h) },
      async repond(q, v, b) { const i = ORDRE.indexOf(q); if (i >= 0) await ouvre(tige.querySelector(`[data-c="${i}"]`), b) },
      debutTest() { tige.classList.add('grand') },
      exo(x, i, ok, b) { const p = tige.querySelector(`[data-t="${i}"]`); if (ok) return ouvre(p, b); p.previousElementSibling.dataset.rate = 1 },
      async fin() { tige.classList.add('fini'); e.style.setProperty('--jour', 1) },
    }
  },
}

// ---------- 3. Le chemin : il avance avec toi, et saute les leçons que tu connais ----------
const chemin = {
  id: 'chemin', nom: 'Le chemin', quoi: 'Tes réponses tracent la route. Au test, il saute les leçons que tu connais.',
  decor() {
    const e = el('section', 'route'), pays = el('div', 'pays'), m = medaillon(), haut = el('div', 'dessus'); e.append(pays, haut, rive()); const dis = parole(haut)
    const PAS = 78, AVANT = 5, N = 25 + AVANT, H = N * PAS + 560; let W = 390, ici = 0, L = null, pierres = []
    const place = i => ({ x: W / 2 + Math.sin(i * .95) * W * .27, y: H - 190 - i * PAS })
    // Le pays glisse au même rythme que le renard : à l'écran, il ne fait que son bond, et reste sous sa bulle
    const sousBulle = () => haut.offsetTop + haut.offsetHeight + 8
    let cam = 0, bouge = false
    const vue = (i, ms = 0) => {
      const h = e.clientHeight, y = Math.max(0, Math.min(H - h, place(i).y - Math.max(h * .7, Math.min(h - 34, sousBulle() + 92)))), a = ms ? new DOMMatrix(getComputedStyle(pays).transform).m42 : 0; cam = y; pays.style.transform = `translateY(${-y}px)`
      if (ms && !doux) pays.animate(Array.from({ length: 21 }, (_, n) => { const k = n / 20; return { transform: `translateY(${a + (-y - a) * k * k * (3 - 2 * k)}px)` } }), { duration: ms, easing: 'linear' })
    }
    const pose = i => { const p = place(i); return { x: p.x - 36, y: p.y - 92 } }
    function dessine() {
      W = e.clientWidth; pays.style.height = `${H}px`; const pts = Array.from({ length: N }, (_, i) => place(i)); let d = `M${pts[0].x} ${pts[0].y + 200}L${pts[0].x} ${pts[0].y}`
      for (let i = 1; i < N; i++) { const a = pts[i - 1], b = pts[i], k = (a.y - b.y) / 2; d += `C${a.x} ${a.y - k} ${b.x} ${b.y + k} ${b.x} ${b.y}` }
      const collines = Array.from({ length: 11 }, (_, i) => { const y = H - 70 - i * 280; return `<path d="M0 ${y}C${W * .25} ${y - 60} ${W * .45} ${y - 70} ${W * .62} ${y - 24}S${W * .9} ${y + 20} ${W} ${y - 18}V${H}H0Z" fill="${i % 2 ? '#dcecf6' : '#cbe2f1'}"/>` }).reverse().join('')
      pays.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">${collines}<path d="${d}" class="bord"/><path d="${d}" class="sol"/></svg>`
      pierres = pts.map((p, i) => { const q = el('div', i < AVANT ? 'pancarte' : 'pierre', i < AVANT ? '' : String(i - AVANT + 1)); q.style.cssText = `left:${p.x}px;top:${p.y}px`; q.dataset.cote = p.x > W / 2 ? 'g' : 'd'; pays.append(q); return q }); pays.append(m.e); m.e.style.transform = `translate(${pose(ici).x}px,${pose(ici).y}px)`; vue(ici); new ResizeObserver(() => bouge || vue(ici)).observe(e); new ResizeObserver(() => bouge || vue(ici, 260)).observe(haut)
    }
    // On attend qu'il ait commencé à parler : la bulle a sa vraie hauteur, le bond s'arrête dessous
    async function va(i, ms = 640, saut = 60) { if (i === ici) return; bouge = true; await null; const a = pose(ici), b = pose(i); ici = i; vue(i, ms); const libre = Math.min(a.y, b.y) - cam - sousBulle(); await bondit(m.e, a, b, ms, Math.max(8, Math.min(saut, libre))); bouge = false; vue(ici, 260) }
    const ORDRE = ['prenom', 'pourquoi', 'suite', 'age', 'niveau']
    return { el: e, r: m.r, pret: dessine, async dit(t, h) { dis(t); m.r.joue(h) },
      async repond(q, v) { const i = ORDRE.indexOf(q); if (i < 0) return; const p = pierres[i]; p.textContent = v; p.dataset.la = 1; surgit(p); if (i) await va(i) },
      async exo(x, i, ok, b, S, n) { if (!ok) return; const a = Math.max(ici, AVANT - 1), z = AVANT + n - 1; if (z <= ici) return; await va(z, 900, 120); for (let k = Math.max(AVANT, a); k < z; k++) { pierres[k].dataset.su = 1 } },
      async fin(n, S, L) { const z = AVANT + n - 1; await va(z, 800, 90); const p = pierres[z]; p.dataset.ici = 1; pierres.forEach((q, k) => { if (k >= AVANT + L.lecons.length) q.hidden = true }) },
    }
  },
}

// ---------- 4. L'escalier : on choisit sa marche, puis on vérifie ensemble ----------
const escalier = {
  id: 'escalier', nom: "L'escalier", quoi: 'Tu écoutes cinq phrases et tu choisis ta marche. Il vérifie avec toi, en montant ou en descendant.',
  niveauDit: S => `Jusqu'où tu montes, ${S.prenom} ? Écoute, et choisis la dernière marche que tu comprends.`,
  niveau: {
    choix: L => [...L.marches.map((m, i) => ['mots', m.nom, i ? 'quelques phrases' : 'quelques mots', m.depart, m, i + 1]).reverse(), ['debut', 'Je découvre tout', "un seul mot, pour l'instant", 0, null, 0]],
    options: () => ({ classe: 'marches', contenu(b, c) { b.append(el('b', '', c[1])); b.style.setProperty('--n', c[5]); b.dataset.marche = c[5]; if (c[4]) { b.append(el('small', '', c[4].t)); const h = el('span', 'hp mini'); h.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'; h.setAttribute('aria-label', `Écouter ${c[4].t}`); h.onclick = x => { x.stopPropagation(); son.dis(c[4].voix, 1.5) }; b.append(h) } } }),
  },
  decor() {
    const e = el('section', 'palier'), m = medaillon(), gradins = el('div', 'gradins'); e.append(gradins, m.e); const dis = parole(e); let ici = 0
    for (let i = 1; i <= 5; i++) { const g = el('div'); g.style.setProperty('--n', i); gradins.append(g) }
    const pose = i => { const E = e.getBoundingClientRect(); if (!i) return { x: 18, y: E.height - 82 }; const g = gradins.children[i - 1].getBoundingClientRect(); return { x: Math.min(E.width - 76, g.left - E.left + g.width / 2 - 34), y: g.top - E.top - 68 } }
    const va = async i => { i = Math.max(0, Math.min(5, i)); if (i === ici) return; const a = pose(ici), b = pose(i); ici = i; await bondit(m.e, a, b, 560, 46); if (i) gradins.children[i - 1].dataset.vu = 1 }
    const marche = i => [1, 1, 1, 2, 3, 4, 4, 5, 5][i]
    return { el: e, r: m.r, pret() { const p = pose(0); m.e.style.transform = `translate(${p.x}px,${p.y}px)`; const o = new ResizeObserver(() => { const q = pose(ici); m.e.style.transform = `translate(${q.x}px,${q.y}px)` }); o.observe(e) }, async dit(t, h) { dis(t); m.r.joue(h) },
      async question(q) { e.dataset.q = q }, async repond(q, v, b) { if (q !== 'niveau') await bondit(m.e, pose(ici), pose(ici), 380, 26); else { delete e.dataset.q; await attends(380); await va(+b.dataset.marche) } },
      debutTest() { delete e.dataset.q },
      async exo(x, i, ok) { await va(ok ? marche(i) : Math.max(0, marche(i) - 1)) },
      async fin(n, S) { delete e.dataset.q; const ok = S.rep.filter(r => r.ok).map(r => marche(r.i)); await va(ok.length ? Math.max(...ok) : 0); if (ici) gradins.children[ici - 1].dataset.ici = 1 },
    }
  },
}

// ---------- 5. La phrase et la journée : une phrase à compléter sur soi, puis un test comme une vraie journée ----------
const CIEL = { 8: ['#cfe9fa', '#fdf1e2'], 10: ['#a9dbf6', '#e4f3fb'], 12: ['#8ccaf8', '#d6ecfb'], 15: ['#9ad0f3', '#eaf4fa'], 17: ['#a9c8e8', '#fbdcc8'], 19: ['#8fa9d3', '#f8bda0'], 20: ['#4d6ea3', '#e9a793'], 22: ['#1a2c44', '#3a5f90'] }
const LIEU = { famille: 'avec tes proches', voyage: 'en voyage', travail: 'avec tes collègues', plaisir: 'avec des amis' }
const journee = {
  id: 'journee', nom: 'La phrase et la journée', quoi: 'Tu complètes une phrase sur toi. Puis le test est une journée entière, du matin au soir.', liste: 'jour',
  decor() {
    const e = el('section', 'page'), m = medaillon(), haut = el('div', 'tete'), ph = el('div', 'texte'); haut.append(m.e); e.append(haut, ph, rive()); const dis = parole(haut)
    const TROUS = [["Je m'appelle ", 'prenom'], [" et j'apprends ", 'langue'], [' ', 'suite'], [". J'ai ", 'age'], [', et je connais ', 'niveau'], ['.', null]], trous = {}
    for (const [avant, q] of TROUS) { ph.append(el('span', '', undefined)); ph.lastChild.textContent = avant; if (q) { const t = el('span', 'trou', ''); t.dataset.q = q; trous[q] = t; ph.append(t) } }
    let soleil
    return { el: e, r: m.r, async dit(t, h) { dis(t); m.r.joue(h) },
      question(q) { if (q === 'pourquoi') q = 'suite'; for (const t of ph.querySelectorAll('.trou')) delete t.dataset.ici; if (trous[q]) trous[q].dataset.ici = 1; if (q === 'compte') ph.dataset.finie = 1 },
      async repond(q, v, b, S) { const t = trous[q === 'pourquoi' ? 'suite' : q]; if (!t) return; const avant = b.getBoundingClientRect(); t.textContent = fr(q === 'langue' ? T.DE[S.langue] : q === 'age' ? S.age : q === 'niveau' ? S.niveauMot : q === 'suite' ? T.moi(S.raison) : q === 'pourquoi' ? { famille: 'pour mes proches', voyage: 'pour voyager', travail: 'pour avancer', plaisir: 'pour le plaisir' }[S.pourquoi] : v); t.dataset.plein = 1; delete t.dataset.ici; await vient(t, avant, 460) },
      debutTest(S) { e.dataset.jour = 1; const c = el('div', 'heures'); soleil = el('div', 'astre'); c.append(soleil, el('p', 'moment', `Une journée ${LIEU[S.pourquoi]}`)); ph.replaceWith(c); arrive(c) },
      avant(x) { const [a, b] = CIEL[x.h]; e.style.setProperty('--h', a); e.style.setProperty('--b', b); e.dataset.nuit = x.h >= 20 ? 1 : ''; const k = (x.h - 7) / 16; soleil.style.setProperty('--k', k); soleil.style.setProperty('--y', Math.sin(Math.PI * k)); soleil.textContent = `${x.h} h` },
      exo(x, i, ok) { if (ok) m.r.joue('fete') },
    }
  },
}
export const MAQUETTES = [conversation, fleur, chemin, escalier, journee]
