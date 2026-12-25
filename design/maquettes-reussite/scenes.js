// Les cinq mises en scène. Chacune répond aux mêmes moments : accueil, repond, plan, lecon, juste, faux, presque, fete, fin, repart
import { creeMonde } from './monde.js'
import { attends, el } from './moteur.js'

const GAMME = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81]   // pentatonique : toujours juste, toujours plus haut
const cree = (html, classe) => { const e = document.createElement('div'); if (classe) e.className = classe; e.innerHTML = html; return e }
const SVG = 'http://www.w3.org/2000/svg'
const petales = (n, d, fill, tour = 0) => Array.from({ length: n }, (_, i) => `<path d="${d}" fill="${fill}" transform="rotate(${360 / n * i + tour})"/>`).join('')
const compte = async (ctx, cible, n, chaque, ms = 230) => { for (let i = 1; i <= n && ctx.vivant(); i++) { cible.textContent = i; cible.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.34,1.56,.64,1)' }); chaque(i); await attends(ms) } }
const grand = (ctx, { note, total, titre }) => { const g = cree(`<p class="chiffre"><b>0</b><span>sur ${total}</span></p><h2></h2>`, 'grand-moment'); g.querySelector('h2').textContent = titre; ctx.racine.append(g); return { el: g, chiffre: g.querySelector('b'), titre: g.querySelector('h2'), part: () => g.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-24px)' }], { duration: 200, fill: 'forwards' }).finished.then(() => g.remove(), () => g.remove()) } }

// ============ 1. Le carnet : le papier, l'encre, le tampon ============
const tampon = (texte = '') => `<svg viewBox="-60 -60 120 120" aria-hidden="true"><circle r="54" fill="none" stroke="currentColor" stroke-width="5"/>${petales(16, 'M0-48 C7-42 7-34 0-29 C-7-34-7-42 0-48Z', 'currentColor')}<circle r="25" fill="none" stroke="currentColor" stroke-width="3.500"/>${texte ? `<text text-anchor="middle" y="7" font-size="20" stroke="none" font-weight="800" fill="currentColor" font-family="Gabarito">${texte}</text>` : '<path d="M-12 1l8 9L13-10" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'}</svg>`
export const carnet = {
  id: 'carnet', nom: 'Le carnet', image: 'bureau', force: 1, sens: 'Le papier et l’encre',
  phrase: 'Il écrit tes réponses à la main et tamponne chaque réussite. Calme et chaleureux.',
  monte(ctx) {
    const { son, renard, fx } = ctx, M = creeMonde(ctx, 'bureau', { sol: '#ecd2b4' }); M.vise({ fx: .5, fy: 1, vx: .5, vy: 1 })
    ctx.racine.append(renard.el)
    const encre = ['#244c78', '#18365a', '#5f86bd'], papier = ['#f6c1a8', '#d9694a', '#244c78', '#ffffff', '#ffb35c']
    const haut = () => ctx.H * .4 + 12
    const pose = (x, l) => renard.place({ x: ctx.L * x, y: haut(), l })
    const frappe = (parent, { texte, couleur, tour = -12, classe = '' } = {}) => {
      const t = cree(tampon(texte), `tampon ${classe}`); t.style.color = couleur ?? ''; parent.append(t)
      t.animate([{ transform: `rotate(${tour - 9}deg) scale(2.1)`, opacity: 0 }, { transform: `rotate(${tour}deg) scale(.93)`, opacity: 1, offset: .55 }, { transform: `rotate(${tour}deg) scale(1)`, opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' })
      setTimeout(() => { son.joue('thump', { volume: .9 }); son.vibre(45); ctx.secoue(4, 180); const p = ctx.ici(t); fx.eclate(p.x, p.y, { n: 12, couleurs: couleur ? [couleur] : encre, forme: 'rond', force: 210, g: 300, taille: [2, 6], vie: .5 }) }, 130)
      return t
    }
    const plume = n => { for (let i = 0; i < n; i++) son.souffle({ t: i * .11, dur: .08, vol: .05, freq: 2600 + (i % 3) * 700, type: 'bandpass' }) }
    return {
      accueil() { pose(.5, Math.min(220, ctx.H * .3)) },
      repond() { plume(6) },
      plan() { frappe(ctx.racine, { classe: 'coin', tour: 10 }); setTimeout(() => ctx.racine.querySelector('.tampon.coin')?.remove(), 2600) },
      lecon() { ctx.racine.querySelector('.tampon.coin')?.remove(); pose(.5, Math.min(178, ctx.H * .25)) },
      async juste({ n, carte, fete: f, ou }) {
        son.note(GAMME[n + 1], { vol: .26 }); son.note(GAMME[n + 3], { t: .09, vol: .2 })
        frappe(carte, { couleur: f ? '#d9694a' : '', tour: -14 + (n * 7) % 22 })
        if (f) { renard.joue('saut', 'fier'); son.joue('pet_renard', { volume: .7, delai: .2 }); fx.eclate(ctx.L / 2, haut() - 60, { n: 34, couleurs: papier, forme: ['petale', 'carre'], force: 430 }); son.joue('streak', { volume: .6 }) } else { renard.joue('fier'); fx.eclate(ou.x, ou.y, { n: 12, couleurs: papier, force: 240 }) }
        await attends(f ? 1900 : 1250)
      },
      faux() { son.joue('bad', { volume: .6 }); renard.joue('desole') }, presque() { renard.joue('fier') },
      async fete({ note, total, parfait }) {
        renard.joue('ecoute'); renard.place({ x: ctx.L / 2, y: ctx.H * .4, l: Math.min(200, ctx.H * .27) })
        const p = cree(`<h2>Ta page du jour</h2><div class="six">${'<span></span>'.repeat(total)}</div>`, 'bulletin'); ctx.racine.append(p)
        p.animate([{ transform: 'translateY(60%) rotate(3deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); son.joue('zip', { volume: .4 }); await attends(560)
        const cases = [...p.querySelectorAll('.six span')]
        for (let i = 0; i < note && ctx.vivant(); i++) { frappe(cases[i], { tour: -12 + i * 9 % 25 }); son.note(GAMME[i], { t: .13, vol: .2 }); await attends(250) }
        await attends(420); if (!ctx.vivant()) return p.remove()
        frappe(p, { texte: `${note}/${total}`, couleur: parfait ? '#c8374f' : '#d9694a', tour: -8, classe: 'geant' })
        setTimeout(() => { ctx.secoue(11, 340); son.joue('lesson_win', { volume: .8 }); son.vibre([80, 40, 120]); renard.joue('saut', 'danse') }, 140)
        await attends(260); fx.eclate(ctx.L / 2, ctx.H * .62, { n: parfait ? 90 : 46, couleurs: papier, forme: ['petale', 'carre'], force: parfait ? 720 : 520 }); if (parfait) fx.pluie({ n: 120, couleurs: papier, duree: 2.4 })
        await attends(parfait ? 2900 : 2000); p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 }).finished.then(() => p.remove(), () => p.remove()); await attends(170)
      },
      fin({ note }) { renard.joue(note >= 4 ? 'fier' : 'ecoute'); pose(.5, Math.min(200, ctx.H * .27)) },
      demonte: () => M.fin(),
    }
  },
}

// ============ 2. La rosace : elle s'ouvre avec toi, pétale après pétale ============
const PALETTES = [['#ff8f52', '#ffd0b3', '#e2543f', '#ffb35c', '#ffffff', '#f77f6e'], ['#7fd0f2', '#ffb35c', '#ffffff', '#ff8f52', '#a9e3f7', '#ffd9a0'], ['#ffb35c', '#9cc3ee', '#ffffff', '#ff8f52', '#cfe2f7', '#f6c1a8'], ['#ff8f52', '#7fd0f2', '#ffd35c', '#f77f6e', '#8fe0b8', '#ffffff']]
export const rosace = {
  id: 'rosace', nom: 'La rosace', fond: '#18365a', force: 2, sens: 'La couleur',
  phrase: 'Chaque réussite inonde l’écran de couleur et ouvre une couronne. Une erreur laisse un vide à combler.',
  monte(ctx) {
    const { son, renard, fx } = ctx; let C = PALETTES[ctx.reponses.pourquoi], cx = 0, cy = 0, k = 1, ouvertes = 0
    ctx.scene.style.background = 'radial-gradient(circle at 50% 26%, #2f649b, #18365a 62%, #122a48)'
    const s = document.createElementNS(SVG, 'svg'); s.setAttribute('viewBox', '-330 -330 660 660'); s.setAttribute('class', 'rosace'); s.setAttribute('aria-hidden', 'true')
    const D = [[14, 'M0-104 C20-122 20-142 0-158 C-20-142-20-122 0-104Z'], [28, 'M0-160 a8 8 0 1 0 .1 0Z'], [20, 'M0-180 L15-203 L0-226 L-15-203Z'], [20, 'M0-206 C24-226 24-252 0-270 C-24-252-24-226 0-206Z'], [40, 'M0-272 a7 7 0 1 0 .1 0Z'], [24, 'M0-288 C22-296 26-318 0-328 C-26-318-22-296 0-288Z']]
    s.innerHTML = D.map(([n, d], i) => `<g class="couronne" data-i="${i}"><g class="tourne" style="animation-duration:${38 + i * 9}s;animation-direction:${i % 2 ? 'reverse' : 'normal'}">${petales(n, d, 'var(--c)', i % 2 ? 180 / n : 0)}</g></g>`).join('') + '<circle r="96" fill="#fff"/><circle r="96" fill="none" stroke="#f6c1a8" stroke-width="9"/>'
    ctx.scene.append(s); ctx.racine.append(renard.el)
    const G = [...s.querySelectorAll('.couronne')], teinte = () => G.forEach((g, i) => g.style.setProperty('--c', C[i])); teinte()
    const pose = (y, z, ms = 0, l = 150) => { cx = ctx.L / 2; cy = ctx.H * y; k = z; const t = ctx.L * 1.12; s.style.width = s.style.height = `${t}px`; s.style.transition = ms ? `transform ${ms}ms cubic-bezier(.3,.9,.25,1)` : 'none'; s.style.transform = `translate(${cx - t / 2}px,${cy - t / 2}px) scale(${z})`; const r = t * z * 96 / 660; renard.place({ x: cx, y: cy + r * 1.02, l: l * (r / 62) * .93 }) }
    const ouvre = (i, v = true) => { const g = G[i]; if (!g) return; g.dataset.ouverte = v ? 1 : 0; if (v) g.animate([{ transform: 'scale(.72) rotate(-26deg)', opacity: .1 }, { transform: 'scale(1.07) rotate(4deg)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' }) }
    // La couleur part du doigt, couvre tout, puis se retire dans la rosace
    const inonde = async (ou, c, garde = 90) => {
      if (son.doux) return
      const f = el('i', 'flot'), R = Math.hypot(ctx.L, ctx.H) * 1.05; f.style.cssText = `background:${c};width:${2 * R}px;height:${2 * R}px;left:${-R}px;top:${-R}px`; ctx.scene.append(f)
      await f.animate([{ transform: `translate(${ou.x}px,${ou.y}px) scale(.01)` }, { transform: `translate(${ou.x}px,${ou.y}px) scale(1)` }], { duration: 330, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }).finished
      await attends(garde)
      await f.animate([{ transform: `translate(${cx}px,${cy}px) scale(1)` }, { transform: `translate(${cx}px,${cy}px) scale(.09)`, opacity: 1, offset: .9 }, { transform: `translate(${cx}px,${cy}px) scale(.07)`, opacity: 0 }], { duration: 430, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished
      f.remove()
    }
    const accord = (n, vol = .15) => [0, 4, 7, 12].forEach((d, i) => son.note(60 + [0, 2, 4, 5, 7, 9, 12][n] + d, { t: i * .055, vol, dur: 1.5, timbre: 'verre' }))
    return {
      accueil() { ouvertes = 0; G.forEach((_, i) => ouvre(i, false)); pose(.225, 1) },
      async repond(i, n, ou) { if (i === 0) { C = PALETTES[n]; teinte() } accord(i, .12); await inonde(ou, C[i], 0); if (ctx.vivant()) ouvre(i) },
      plan() { ouvre(4); setTimeout(() => ouvre(5), 260); accord(5, .12) },
      lecon(deja) { ouvertes = deja; G.forEach((g, i) => { g.dataset.ouverte = i < deja ? 1 : 0 }); pose(.225, 1, 700) },
      async juste({ n, ou, fete: f }) {
        accord(n); son.souffle({ dur: .5, vol: .07, freq: 500, type: 'bandpass', monte: 4200 }); son.vibre(f ? [30, 30, 60] : 25)
        await inonde(ou, C[n - 1]); if (!ctx.vivant()) return
        ouvre(n - 1); renard.joue('saut', f ? 'danse' : 'fier'); fx.anneau(cx, cy, C[n - 1], { r0: 60, r1: ctx.L * .7, s: 16, vie: .7 })
        fx.eclate(cx, cy, { n: f ? 60 : 22, couleurs: C, force: f ? 620 : 420, g: 220, taille: [8, 17], vie: 1.4 })
        if (f) { son.joue('streak', { volume: .6 }); s.dataset.vite = 1; [0, .12, .24].forEach((d, i) => fx.anneau(cx, cy, C[i], { r0: 60, r1: ctx.L, s: 22, vie: .9, delai: d })); await attends(1300); delete s.dataset.vite }
        await attends(640)
      },
      faux() { son.joue('bad', { volume: .6 }); renard.joue('desole') }, presque() { renard.joue('fier') },
      async fete({ note, total, parfait }) {
        const g = grand(ctx, { note, total, titre: parfait ? 'Ta rosace est entière' : `Encore ${total - note} couronne${total - note > 1 ? 's' : ''} à ouvrir` }); g.titre.style.opacity = 0
        G.forEach(c => { c.dataset.ouverte = 0 }); renard.joue('ecoute'); pose(.36, .92, 500); await attends(520)
        await compte(ctx, g.chiffre, note, i => { ouvre(i - 1); accord(i, .11); son.vibre(18); fx.anneau(cx, cy, C[i - 1], { r0: 50, r1: ctx.L * .75, s: 14, vie: .7 }) }, 330)
        if (!ctx.vivant()) return
        await attends(180); s.dataset.vite = 1; pose(.36, 1.3, 620); renard.joue('saut', 'danse'); son.joue('lesson_win', { volume: .8 }); son.vibre([60, 40, 110])
        g.titre.style.opacity = 1; g.titre.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 300 })
        fx.eclate(cx, cy, { n: parfait ? 130 : 70, couleurs: C, force: parfait ? 860 : 640, g: 160, taille: [9, 20], vie: 2 })
        if (parfait) { await inonde({ x: cx, y: cy }, '#ff8f52', 120); fx.pluie({ n: 150, couleurs: C, forme: 'petale', duree: 2.6 }); for (let i = 0; i < 6; i++) fx.anneau(cx, cy, C[i], { r0: 80, r1: ctx.H * .7, s: 26, vie: 1.2, delai: i * .13 }) }
        await attends(parfait ? 3000 : 2100); delete s.dataset.vite; await g.part()
      },
      fin({ note }) { pose(.225, 1, 520); renard.joue(note >= 4 ? 'danse' : 'ecoute') },
    }
  },
}

// ============ 3. Le sommet : chaque bonne réponse le fait grimper ============
const PLACES = [[.7, .792], [.3, .692], [.68, .588], [.3, .487], [.68, .385], [.32, .292], [.52, .152]]
export const sommet = {
  id: 'sommet', nom: 'Le sommet', image: 'falaise', force: 3, sens: 'Le voyage',
  phrase: 'Il grimpe la falaise avec toi, de la nuit au plein jour. Ton dernier drapeau est planté : dépasse-le.',
  monte(ctx) {
    const { son, renard, fx } = ctx, M = creeMonde(ctx, 'falaise', { sol: 'linear-gradient(#f0c3bb 50%, #2f7f9c 50%)', ciel: .16 }), fleurs = ['#ffffff', '#ffd35c', '#ff8f52', '#8fd06a']
    const nuit = el('i', 'nuit'), rayons = el('i', 'rayons'); M.el.append(rayons, renard.el); ctx.scene.append(nuit)
    let ou = 0; const Z = 1.55, l = () => M.w * .27
    const jour = (n, ms = 900) => { nuit.style.transition = `opacity ${ms}ms ease`; nuit.style.opacity = .5 * (1 - n / 6) ** 1.2 }
    const cam = (n, ms, z = Z) => { const [x, y] = PLACES[n]; return M.vise({ fx: x * .8 + .1, fy: y, z, vx: .5, vy: .37 }, ms) }
    const place = n => { ou = n; const [x, y] = PLACES[n]; renard.place({ ...M.p(x, y), l: l() }); renard.regarde(x > .5 ? -1 : 1) }
    const drapeau = (n, texte, classe = '') => { const d = cree(`<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M8 68V6" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M10 8 C24 1 34 16 52 8 V32 C34 40 24 25 10 32Z" fill="currentColor"/></svg><span></span>`, `drapeau ${classe}`); d.lastChild.textContent = texte; const [x, y] = PLACES[n]; d.dataset.cote = n === 6 ? 'milieu' : x > .5 ? 'droite' : 'gauche'; d.style.left = `${(n === 6 ? .72 : x + (x > .5 ? .12 : -.14)) * 100}%`; d.style.top = `${(y - .012) * 100}%`; M.el.insertBefore(d, renard.el); d.animate([{ transform: 'translate(-20%,-100%) scaleY(.2)', opacity: 0 }, { transform: 'translate(-20%,-100%) scaleY(1.12)', opacity: 1, offset: .7 }, { transform: 'translate(-20%,-100%)', opacity: 1 }], { duration: 420 }); return d }
    const sansDrapeaux = () => M.el.querySelectorAll('.drapeau').forEach(d => d.remove())
    M.el.addEventListener('taille', () => { place(ou) })
    const saute = async (n, haut = 1) => { const [x, y] = PLACES[n]; renard.regarde(x > PLACES[ou][0] ? 1 : -1); ou = n; renard.joue('saut', 'fier'); son.joue('throw', { volume: .5 }); await renard.bond({ ...M.p(x, y), l: l() }, { ms: 560, haut: M.h * .06 * haut }) }
    return {
      accueil() { sansDrapeaux(); place(0); cam(0, 0); jour(0, 0) },
      repond(i) { jour(i * .5); [0, 1].forEach(k => son.note(GAMME[i + k * 2], { t: k * .09, vol: .2 })); const p = M.ecran(...PLACES[ou]); fx.eclate(p.x, p.y, { n: 12, couleurs: fleurs, force: 200 }) },
      // Le plan : on lève les yeux jusqu'au sommet, puis on revient
      async plan() { jour(3.4, 1500); drapeau(6, 'Le sommet', 'or'); drapeau(4, 'La dernière fois'); son.souffle({ dur: 2, vol: .05, freq: 300, type: 'bandpass', monte: 1500 }); M.vise({ fx: .5, fy: .152, z: 1.25, vx: .5, vy: .33 }, 1700); await attends(2500); if (ctx.vivant()) { cam(0, 1500); jour(.6, 1500) } },
      lecon(deja) { sansDrapeaux(); place(deja); cam(deja, 900); jour(deja); drapeau(4, 'La dernière fois') },
      async juste({ n, fete: f, ou: doigt }) {
        son.note(GAMME[n], { vol: .28 }); son.note(GAMME[n + 2], { t: .08, vol: .24 }); fx.eclate(doigt.x, doigt.y, { n: 12, couleurs: fleurs, force: 240 }); son.vibre(18)
        cam(n, 850); jour(n); await saute(n, f ? 1.8 : 1); if (!ctx.vivant()) return
        await attends(250); const p = M.ecran(...PLACES[n]); son.joue('thump', { volume: .45, vitesse: 1.5 }); son.vibre(f ? [40, 40, 60] : 30); fx.anneau(p.x, p.y, '#ffffff', { r0: 10, r1: 90, s: 9 }); fx.eclate(p.x, p.y - 6, { n: f ? 46 : 16, couleurs: fleurs, haut: 1, ouvre: 2.4, force: f ? 560 : 300 })
        if (f || n === 5) { renard.joue('danse'); son.joue('streak', { volume: .6 }); son.joue('pet_renard', { volume: .6 }) }
        if (n === 5) M.el.querySelector('.drapeau')?.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.8)' }, { filter: 'brightness(1)' }], { duration: 700 })
        await attends(f ? 1250 : 620)
      },
      faux() { son.joue('bad', { volume: .6 }); renard.joue('desole') }, presque() { renard.joue('fier') },
      async fete({ note, total, avant, parfait }) {
        sansDrapeaux(); place(Math.max(0, note - 1)); jour(note); M.vise({ fx: .5, fy: PLACES[note][1], z: 1, vx: .5, vy: parfait ? .33 : .46 }, 1100); renard.joue('fier')
        const g = grand(ctx, { note, total, titre: parfait ? 'Le sommet !' : note > avant ? 'Plus haut que la dernière fois' : 'Belle montée' }); g.titre.style.opacity = 0
        await attends(700); if (avant < total) drapeau(avant, 'La dernière fois'); son.note(67, { vol: .15 }); await attends(500)
        await compte(ctx, g.chiffre, note, i => { son.note(GAMME[i], { vol: .2 }); son.vibre(10) }, 170); if (!ctx.vivant()) return
        await saute(note, 2.2); if (!ctx.vivant()) return
        const p = M.ecran(...PLACES[note]); drapeau(note, parfait ? 'Sans faute' : 'Aujourd’hui', 'or'); son.joue('thump', { volume: .8 }); son.joue('lesson_win', { volume: .8 }); son.vibre([70, 40, 110]); ctx.secoue(6)
        renard.joue('danse'); const a = M.p(...PLACES[note]); rayons.style.left = `${a.x}px`; rayons.style.top = `${a.y - l() * .5}px`; rayons.dataset.vif = 1
        g.titre.style.opacity = 1; g.titre.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 300 })
        fx.eclate(p.x, p.y - 40, { n: parfait ? 120 : 60, couleurs: fleurs, force: parfait ? 800 : 560, g: 300, vie: 1.8 }); if (parfait) fx.pluie({ n: 130, couleurs: fleurs, forme: 'petale', duree: 2.6 })
        await attends(parfait ? 3200 : 2300); await g.part()
      },
      fin({ note }) { cam(note, 800, 1.2) }, repart() { delete rayons.dataset.vif },
      demonte: () => M.fin(),
    }
  },
}

// ============ 4. Le concert : chaque réussite ajoute un instrument ============
export const concert = {
  id: 'concert', nom: 'Le concert', image: 'kiosque', force: 4, sens: 'Le son',
  phrase: 'Chaque réussite ajoute un instrument et allume une lanterne. À la fin, c’est toi qui as composé.',
  monte(ctx) {
    const { son, renard, fx } = ctx, M = creeMonde(ctx, 'kiosque', { sol: '#1d2f3f' }), INSTRUMENTS = ['le kalimba', 'les maracas', 'la basse', 'le marimba', 'les tambours', 'la flûte']
    const feu = ['#ffb35c', '#ff8f52', '#f77f6e', '#ffd9a0', '#7fd0f2', '#ffffff'], soir = el('i', 'soir'), ondes = document.createElement('canvas'); ondes.className = 'ondes'
    M.el.append(renard.el); ctx.scene.append(soir, ondes)
    const guirlande = cree(`<svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 3 Q50 21 100 3" fill="none" stroke="#f6c1a8" stroke-width="1.500" vector-effect="non-scaling-stroke"/></svg>${feu.map((c, i) => `<i style="--c:${c};left:${11 + i * 15.6}%;top:${[42, 68, 80, 80, 68, 42][i]}%"></i>`).join('')}`, 'guirlande'); ctx.scene.append(guirlande)
    const L = [...guirlande.querySelectorAll('i')], x = ondes.getContext('2d')
    let actifs = 0, prochain = 0, pas = 0, minuteur = 0, raf = 0, coup = 0, melodie = [0, 2, 4, 2], fort = 1, piste = null, filtre = null
    const T = 60 / 104 / 2, ACC = [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 59, 62, 67]]
    // La boucle : deux secondes d'avance au plus, chaque instrument sur sa grille de croches
    function musique() {
      const c = son.contexte(); if (!c) return
      if (!piste) { piste = c.createGain(); filtre = c.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 12000; piste.connect(filtre).connect(son.bus()); prochain = c.currentTime + .1 }
      if (prochain < c.currentTime - .5) prochain = c.currentTime + .05
      while (prochain < c.currentTime + .25) {
        const p = pas % 32, mes = Math.floor(p / 8), a = ACC[mes], b = p % 8, o = { abs: prochain, vers: piste }
        if (actifs > 0) son.note(a[1 + [0, 1, 2, 1, 2, 0, 1, 2][b]] + 12, { ...o, vol: .13, dur: .7 })
        if (actifs > 1) son.souffle({ ...o, dur: b % 2 ? .05 : .08, vol: b % 2 ? .035 : .06 })
        if (actifs > 2 && (b === 0 || b === 3 || b === 6)) son.note(a[0], { ...o, vol: .3, dur: .5, timbre: 'basse' })
        if (actifs > 3 && (b === 2 || b === 5)) a.slice(1).forEach(n => son.note(n, { ...o, vol: .1, dur: .35 }))
        if (actifs > 4) { if (b === 0 || b === 4) { son.note(b ? 45 : 36, { ...o, vol: .42, dur: .22, timbre: 'basse' }); son.souffle({ ...o, dur: .05, vol: .08, freq: 900, type: 'bandpass' }) } if (b === 2 || b === 6) son.souffle({ ...o, dur: .13, vol: .15, freq: 1900, type: 'bandpass' }) }
        if (actifs > 5 && b % 2 === 0) { const n = melodie[(b / 2 + mes) % 4]; son.note(a[1 + (n % 3)] + (n > 2 ? 24 : 12), { ...o, vol: .13, dur: T * 2.3, timbre: 'flute' }) }
        if (b % 2 === 0) { const d = (prochain - c.currentTime) * 1000; setTimeout(() => { coup = 1; if (fort > 1 && ctx.vivant()) fx.eclate(Math.random() * ctx.L, ctx.H * (.15 + Math.random() * .3), { n: 9, couleurs: feu, force: 230, g: 90, vie: 1 }) }, d) }
        prochain += T; pas++
      }
    }
    minuteur = setInterval(musique, 60); musique()
    function dessine(t) {
      raf = requestAnimationFrame(dessine); const w = ondes.clientWidth, h = ondes.clientHeight; if (ondes.width !== w) { ondes.width = w; ondes.height = h }
      coup *= .93; x.clearRect(0, 0, w, h); if (!actifs) return
      const my = M.ecran(.5, .7).y; x.lineCap = 'round'
      for (let i = 0; i < actifs; i++) { x.strokeStyle = feu[i]; x.globalAlpha = .75; x.lineWidth = 3.5; x.beginPath(); const am = (7 + i * 3) * (.5 + coup * 1.5) * fort; for (let X = 0; X <= w; X += 7) { const bord = Math.sin(Math.PI * X / w), Y = my - 26 - i * 9 + Math.sin(X * (.011 + i * .004) + t * .0021 * (1 + i * .22) + i) * am * bord; X ? x.lineTo(X, Y) : x.moveTo(X, Y) } x.stroke() }
      const e = 1 + coup * .05; L.forEach((o, i) => { if (i < actifs) o.style.transform = `translate(-50%,0) scale(${e})` })
    }
    raf = requestAnimationFrame(dessine)
    const SCENE = [.5, .806], place = () => renard.place({ ...M.p(...SCENE), l: M.w * .32 }); M.el.addEventListener('taille', place)
    const etat = (n, eclat) => { actifs = n; L.forEach((o, i) => { o.dataset.vif = i < n ? 1 : 0 }); soir.style.opacity = .36 * (1 - n / 6); if (eclat && L[n - 1]) { const p = ctx.ici(L[n - 1]); fx.anneau(p.x, p.y, feu[n - 1], { r0: 14, r1: 110, s: 14, vie: .7 }); fx.eclate(p.x, p.y, { n: 22, couleurs: feu, force: 330 }) } }
    const danse = () => renard.joue(actifs > 3 ? 'danse' : actifs > 0 ? 'fier' : 'repos'), proche = ms => M.vise({ fx: .5, fy: .806, z: 1, vx: .5, vy: .395 }, ms)
    return {
      accueil() { place(); proche(0); etat(0) },
      repond(i, n) { melodie[i] = (n + i) % 4; for (let k = 0; k <= i; k++) son.note([72, 74, 76, 79][melodie[k]], { t: k * .19, vol: .2, dur: .5, timbre: 'flute' }) },   // tes quatre réponses = un air
      plan() { [...melodie, ...melodie].forEach((m, k) => { son.note([72, 74, 76, 79][m], { t: k * .2, vol: .18, dur: .5, timbre: 'flute' }); son.note([60, 64, 67, 64][k % 4], { t: k * .2, vol: .1 }) }); renard.joue('danse') },
      lecon(deja) { fort = 1; place(); proche(800); etat(deja); danse() },
      async juste({ n, fete: f, ou }) {
        son.vibre(f ? [30, 30, 30, 30, 60] : 25); fx.eclate(ou.x, ou.y, { n: 14, couleurs: feu, force: 260 }); const arrive = ctx.ici(L[n - 1])
        fx.vole(ou, arrive, 5, { ecart: 40, forme: 'rond', s: 11, chacune: i => { if (!i && ctx.vivant()) { etat(n, true); [0, 4, 7, 12].forEach((d, k) => son.note(60 + d, { t: k * .06, vol: .16, timbre: 'verre', dur: .9 })) } } })
        const t = el('p', 'instrument', `${INSTRUMENTS[n - 1][0].toUpperCase()}${INSTRUMENTS[n - 1].slice(1)} ${n === 2 || n === 5 ? 'entrent' : 'entre'} en scène`); ctx.racine.append(t); t.animate([{ opacity: 0, transform: 'translate(-50%,14px)' }, { opacity: 1, transform: 'translate(-50%,0)', offset: .15 }, { opacity: 1, transform: 'translate(-50%,0)', offset: .82 }, { opacity: 0, transform: 'translate(-50%,-10px)' }], { duration: 1500, fill: 'forwards' }).finished.then(() => t.remove(), () => t.remove())
        await attends(640); renard.joue('saut', n > 2 ? 'danse' : 'fier'); if (f) { fort = 1.7; ctx.secoue(4); fx.pluie({ n: 40, couleurs: feu, duree: .8 }); await attends(1100); fort = 1 }
        await attends(900)
      },
      faux() { son.joue('bad', { volume: .5 }); renard.joue('desole'); if (filtre) { const t = son.temps(); filtre.frequency.cancelScheduledValues(t); filtre.frequency.setValueAtTime(420, t); filtre.frequency.exponentialRampToValueAtTime(12000, t + 2.6) } },
      presque() { danse() },
      async fete({ note, total, parfait }) {
        etat(0); renard.joue('ecoute'); M.vise({ fx: .5, fy: 1, z: 1, vx: .5, vy: 1 }, 1200, 'cubic-bezier(.5,0,.2,1)'); guirlande.dataset.haut = 1
        const g = grand(ctx, { note, total, titre: parfait ? 'L’orchestre est au complet' : note === 5 ? 'Il manque la flûte' : `Il manque ${total - note} instruments` }); g.titre.style.opacity = 0; await attends(1100)
        await compte(ctx, g.chiffre, note, i => { etat(i, true); son.vibre(16) }, 330); if (!ctx.vivant()) return
        fort = 2.2; renard.joue('saut', 'danse'); son.joue('lesson_win', { volume: .5 }); son.vibre([50, 40, 50, 40, 100]); g.titre.style.opacity = 1; g.titre.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 300 })
        fx.pluie({ n: parfait ? 160 : 70, couleurs: feu, duree: 2.6 }); if (parfait) L.forEach((o, i) => o.animate([{ translate: '0 0' }, { translate: `${(i - 2.5) * 12}px -190px`, opacity: 0 }], { duration: 2600, delay: 900 + i * 130, easing: 'cubic-bezier(.4,0,.6,1)' }))
        await attends(parfait ? 5200 : 3600); fort = 1.2; await g.part()
      },
      fin() { delete guirlande.dataset.haut; proche(700); danse() }, repart() { fort = 1 },
      demonte() { clearInterval(minuteur); cancelAnimationFrame(raf); if (piste) { piste.gain.setTargetAtTime(0, son.temps(), .08) } M.fin() },
    }
  },
}

// ============ 5. Le grand soir : lumières, lettres géantes, pièces ============
export const spectacle = {
  id: 'spectacle', nom: 'Le grand soir', image: 'theatre', force: 5, sens: 'Tout, très fort',
  phrase: 'Lettres géantes, projecteurs, rideau, pluie de pièces. Le plus proche d’un casino, mais rien n’est au hasard.',
  monte(ctx) {
    const { son, renard, fx } = ctx, M = creeMonde(ctx, 'theatre', { sol: '#0f1428' }), or = ['#ffc97a', '#ff8f52', '#ffffff', '#e2543f', '#ffe2b8']
    const ampoules = cree(Array.from({ length: 19 }, (_, i) => { const a = Math.PI * (i / 18); return `<i style="left:${50 - 47 * Math.cos(a)}%;top:${25 - 18.4 * Math.sin(a)}%;animation-delay:${i % 3 * -.27}s"></i>` }).join(''), 'ampoules')
    const poursuites = cree('<i></i><i></i><i></i>', 'poursuites'), flash = el('i', 'flash'), rideau = cree('<i></i><i></i>', 'rideau')
    M.el.append(ampoules, renard.el); ctx.scene.append(poursuites, rideau); ctx.racine.append(flash)
    const SOL = [.5, .79], place = () => renard.place({ ...M.p(...SOL), l: M.w * .36 }); M.el.addEventListener('taille', place)
    const proche = ms => M.vise({ fx: .5, fy: .79, z: 1, vx: .5, vy: .4 }, ms), eclair = (c = '#fff', o = .75) => { if (!son.doux) { flash.style.background = c; flash.animate([{ opacity: o }, { opacity: 0 }], { duration: 380 }) } }
    const fanfare = (n, t = 0) => [0, 4, 7, 12].forEach((d, i) => son.note(53 + n + d, { t: t + (i > 2 ? .16 : 0), vol: .085, dur: i > 2 ? .6 : .42, timbre: 'cuivre' }))
    const MOTS = ['Bravo !', 'Bien vu !', 'En feu !', 'Superbe !', 'Impeccable !', 'Phénoménal !']
    async function claque(texte, ms = 900, classe = '') {
      const t = el('p', `claque ${classe}`); [...texte].forEach((c, i) => { const s = el('span'); s.textContent = c === ' ' ? '\u00a0' : c; t.append(s); s.animate([{ transform: 'scale(3.2) rotate(14deg)', opacity: 0 }, { transform: 'scale(.86) rotate(-4deg)', opacity: 1, offset: .6 }, { transform: `rotate(${(i % 3 - 1) * 3}deg)`, opacity: 1 }], { duration: 300, delay: i * 26, fill: 'both', easing: 'cubic-bezier(.3,0,.2,1)' }) })
      t.style.setProperty('--n', texte.length); ctx.racine.append(t); await attends(ms); t.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.25)' }], { duration: 200, fill: 'forwards' }).finished.then(() => t.remove(), () => t.remove())
    }
    const roulement = duree => { for (let t = 0; t < duree; t += .052) son.souffle({ t, dur: .07, vol: .05 + .13 * t / duree, freq: 420, type: 'bandpass' }) }
    const lumiere = n => { racineVif(n); poursuites.style.opacity = Math.min(1, .2 + n * .14) }, racineVif = n => { ampoules.style.setProperty('--v', `${Math.max(.28, 1.15 - n * .14)}s`); ampoules.style.opacity = .35 + n * .11 }
    return {
      accueil() { place(); proche(0); lumiere(1) },
      repond(i) { fanfare(i * 2); eclair('#ffc97a', .3); lumiere(i + 1) },
      async plan() { claque('En scène', 900); fanfare(7); ctx.secoue(5) },
      lecon(deja) { place(); proche(800); lumiere(deja); renard.joue('repos') },
      async juste({ n, serie, fete: f, ou }) {
        fanfare([0, 2, 4, 5, 7, 9, 12][n]); son.joue('coins', { volume: .35 }); eclair(f ? '#ff8f52' : '#ffe2b8', f ? .9 : .55); ctx.secoue(f ? 13 : 7); son.vibre(f ? [60, 30, 60, 30, 120] : [40, 20, 30]); lumiere(n)
        fx.eclate(ou.x, ou.y, { n: f ? 60 : 30, couleurs: or, forme: ['carre', 'ruban', 'petale'], force: f ? 760 : 520 }); fx.eclate(ou.x, ou.y, { n: f ? 18 : 8, couleurs: or, forme: 'piece', force: 520, taille: [16, 22], haut: 1, ouvre: 1.8 }); renard.joue('saut', f ? 'danse' : 'fier')
        claque(f ? `Série de ${serie} !` : MOTS[n - 1], f ? 1500 : 800, f ? 'serie' : ''); if (f) { son.joue('streak', { volume: .7 }); fx.pluie({ n: 60, couleurs: or, forme: ['carre', 'ruban'], duree: 1 }); [0, .14, .28].forEach(d => fx.anneau(ctx.L / 2, ctx.H * .3, '#ffc97a', { r0: 40, r1: ctx.L, s: 26, vie: .8, delai: d })) }
        await attends(f ? 1900 : 1150)
      },
      faux() { son.joue('bad', { volume: .7 }); renard.joue('desole'); poursuites.style.opacity = .1 }, presque() { renard.joue('fier'); poursuites.style.opacity = .4 },
      async fete({ note, total, parfait }) {
        ctx.racine.dataset.rideau = 1; son.joue('zip', { volume: .5, vitesse: .7 }); await attends(560); M.vise({ fx: .5, fy: 1, z: 1, vx: .5, vy: 1 }); lumiere(6); renard.joue('danse')
        roulement(1.5); son.vibre([12, 40, 12, 40, 12, 40, 12, 40, 12, 40, 12]); await attends(1500); if (!ctx.vivant()) return
        delete ctx.racine.dataset.rideau; eclair('#fff', 1); fanfare(5); son.joue('thump', { volume: 1 }); ctx.secoue(12, 400)
        const g = grand(ctx, { note, total, titre: parfait ? 'Sans faute !' : 'Quelle leçon !' }); g.el.classList.add('rouleau'); g.titre.style.opacity = 0
        // Le rouleau tourne vite puis s'arrête pile sur la note méritée
        for (let i = 0; i < 15 && ctx.vivant(); i++) { g.chiffre.textContent = i < 14 ? 1 + (i * 5) % 6 : note; g.chiffre.animate([{ transform: 'translateY(-46%)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 50 + i * 9 }); son.note(80, { vol: .05, dur: .05, timbre: 'verre' }); await attends(48 + i * 9) }
        if (!ctx.vivant()) return
        g.chiffre.animate([{ transform: 'scale(1.9)' }, { transform: 'scale(.92)', offset: .6 }, { transform: 'none' }], { duration: 380 }); eclair('#ff8f52', .9); ctx.secoue(15, 420); son.vibre([100, 40, 60, 40, 160]); son.joue('duel_win', { volume: .7 }); fanfare(10); fanfare(12, .3)
        g.titre.style.opacity = 1; g.titre.animate([{ opacity: 0, transform: 'scale(2.4)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 260, fill: 'backwards' })
        renard.joue('saut', 'danse'); const p = M.ecran(...SOL); for (const s of [.08, .92]) fx.eclate(ctx.L * s, p.y, { n: parfait ? 70 : 40, couleurs: or, forme: ['carre', 'ruban', 'petale'], haut: 1, ouvre: 1.3, force: 1050, g: 620, vie: 2.2 })
        fx.pluie({ n: parfait ? 130 : 60, couleurs: or, forme: 'piece', duree: parfait ? 3 : 1.8, taille: [17, 25], g: 320 }); fx.pluie({ n: parfait ? 130 : 60, couleurs: or, forme: ['carre', 'ruban'], duree: 2.6 }); son.joue('coins', { volume: .8, delai: .35 }); if (parfait) { son.joue('coins', { volume: .8, delai: 1.3 }); for (let i = 0; i < 5; i++) setTimeout(() => ctx.vivant() && (eclair(or[i], .35), fanfare(i * 2)), 700 + i * 560) }
        await attends(parfait ? 4200 : 3000); await g.part()
      },
      fin() { proche(700); lumiere(4); renard.joue('danse') }, repart() { fx.vide() },
      demonte() { flash.remove(); M.fin() },
    }
  },
}
export const SCENES = [carnet, rosace, sommet, concert, spectacle]
