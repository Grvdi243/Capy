// ============================================================
//  Effets par-dessus toute la page (étincelles, confettis, braises), sur un seul canvas créé à la demande.
//  createFx() → { burst(x, y, options), anneau(x, y, couleur, options), dispose() } ; x, y en pixels de la page. Ne dessine que s'il y a des particules.
// ============================================================
export const PARTY = ["#f6b93b", "#d8452b", "#54d6a0", "#5fb8ff", "#e0608b", "#fbf3e6"];
export const centerOf = e => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; };

export function createFx() {
  const toile = document.createElement("canvas"), g = toile.getContext("2d"), dpr = Math.min(devicePixelRatio, 2);
  toile.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:20;pointer-events:none";
  toile.setAttribute("aria-hidden", "true");
  document.body.append(toile);
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches, r = (a, b) => a + Math.random() * (b - a);
  let vifs = [], actif = false, avant = 0, fini = false;
  function image(n) {
    if (fini) return; // rendue : ne pas lui redonner sa taille
    const dt = Math.min(.04, (n - avant) / 1000 || .016); avant = n;
    const w = innerWidth, h = innerHeight; if (toile.width !== Math.round(w * dpr)) { toile.width = Math.round(w * dpr); toile.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    vifs = vifs.filter(p => (p.age += dt) < p.vie && p.y < h + 40);
    for (const p of vifs) {
      if (p.age < 0) continue; // il attend son tour
      if (p.forme === "anneau") { const k = 1 - (1 - p.age / p.vie) ** 3; g.globalAlpha = Math.min(1, (p.vie - p.age) / .35); g.strokeStyle = p.c; g.lineWidth = p.t * (1 - k) + .5; g.beginPath(); g.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * k, 0, 7); g.stroke(); continue; }
      p.vy += p.g * dt; const f = 1 - p.frein * dt; p.vx *= f; p.vy *= f; p.x += p.vx * dt + (p.forme === "confetti" ? Math.sin(p.age * 9 + p.a) * .9 : 0); p.y += p.vy * dt;
      const k = 1 - p.age / p.vie; g.globalAlpha = Math.min(1, k * 1.8);
      if (p.forme === "trait") { g.globalCompositeOperation = "lighter"; g.strokeStyle = p.c; g.lineWidth = p.t * k + .5; g.lineCap = "round"; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); g.stroke(); }
      else if (p.forme === "braise") { g.globalCompositeOperation = "lighter"; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.t * (.4 + .6 * k), 0, 7); g.fill(); g.globalAlpha *= .25; g.beginPath(); g.arc(p.x, p.y, p.t * 3, 0, 7); g.fill(); }
      else if (p.forme === "petale") { const s = 2 * p.t * Math.min(1, .3 + p.age * 9); g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.age * p.va); g.scale(1, .55 + .45 * Math.cos((p.a + p.age * p.va) * 1.7)); g.fillStyle = p.c; g.beginPath(); g.moveTo(0, -s / 2); g.bezierCurveTo(s * .55, -s * .2, s * .4, s * .4, 0, s / 2); g.bezierCurveTo(-s * .4, s * .4, -s * .55, -s * .2, 0, -s / 2); g.fill(); g.restore(); }
      else { g.globalCompositeOperation = "source-over"; g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.age * p.va); g.scale(1, Math.cos(p.age * 11 + p.a)); g.fillStyle = p.c; g.fillRect(-p.t, -p.t * .6, p.t * 2, p.t * 1.2); g.restore(); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    if (vifs.length) requestAnimationFrame(image); else { actif = false; g.clearRect(0, 0, w, h); }
  }
  /** n particules partent de (x, y), en pixels de la page. angle : direction moyenne (radians), ouvre : demi-angle. */
  function burst(x, y, { n = 20, forme = "trait", couleurs = ["#fff3b0", "#ffc247", "#ff7a1f"], v = [120, 420], vie = [.3, .8], poids = 700, t = [1.5, 3.5], angle = -Math.PI / 2, ouvre = Math.PI, frein = 1.2 } = {}) {
    if (calme) n = Math.ceil(n / 5);
    for (let i = 0; i < n && vifs.length < 420; i++) { const a = angle + r(-ouvre, ouvre), s = r(...v); vifs.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: poids, frein, vie: r(...vie), age: 0, t: r(...t), c: couleurs[Math.floor(Math.random() * couleurs.length)], forme, a: r(0, 6), va: r(-7, 7) }); }
    reveille();
  }
  /** Un rond qui s'ouvre de r0 à r1 pixels, d'épaisseur t. */
  function anneau(x, y, c, { r0 = 60, r1 = 280, t = 16, vie = .7, delai = 0 } = {}) {
    if (!calme) vifs.push({ x, y, c, r0, r1, t, vie, age: -delai, forme: "anneau", vx: 0, vy: 0, g: 0, frein: 0 });
    reveille();
  }
  function reveille() { if (!actif) { actif = true; avant = performance.now(); requestAnimationFrame(image); } }
  return { burst, anneau, dispose() { fini = true; vifs = []; toile.width = toile.height = 0; toile.remove(); } };
}
