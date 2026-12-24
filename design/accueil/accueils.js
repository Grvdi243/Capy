// Les cinq accueils : chaque fonction reçoit la situation (S) et rend l'écran. Aucune donnée réelle.
{
const RETENU = document.body.dataset.retenu === 'piece'
const SITU = { normal: 'Jour normal', faim: 'Mango a faim', defi: 'Inès te défie', fait: 'Leçon faite', ...(RETENU ? { lettre: 'Une lettre', fievre: 'Fièvre', farce: 'Une farce', urgence: 'Une urgence' } : {}), seul: 'Sans partenaire' }
const TAILLES = { grand: ['Grand iPhone', 390, 844, 50, 24], petit: ['Petit iPhone', 375, 667, 20, 6] }
const PALETTES = { falaise: ['Falaise', '#244c78'], nectar: ['Nectar', '#7f3050'], sillage: ['Sillage', '#4654ab'], mangue: ['Mangue', '#ffcf56'], actuel: ['Actuelle', '#17694f'] }
const choix = { situ: 'normal', taille: 'grand', palette: 'falaise' }, onglet = {}

const b = (cl, dedans, plus = '') => `<button type="button" class="${cl}" ${plus}>${dedans}</button>`
const rond = (ic, nom) => b('rond', D[ic], `aria-label="${nom}"`)
const pieces = () => b('pieces', `<i class="jeton"></i>340 ${D.iStore}`, 'aria-label="340 pièces, ouvrir la boutique"')
const bulle = s => `<p class="bulle ${s === 'faim' ? 'alerte' : ''}">${s === 'faim' ? 'Mango a faim' : s === 'fait' ? 'Mango est aux anges' : 'Mango va bien'}</p>`
const jauges = s => `<div class="jauges">${[['Ventre', s === 'faim' ? 18 : 70, 'v'], ['Amour', 78, 'a'], ['Santé', s === 'fievre' ? 24 : 100, 's']].map(([n, v, c]) => `<div class="${c} ${v < 35 ? 'bas' : ''}"><span>${n}</span><i><b style="width:${v}%"></b></i></div>`).join('')}</div>`
const scene = (img, cl, dedans = '', alt = 'Mango, le chat gris, dans son salon') => `<div class="scene ${cl}"><img src="images/${img}.webp" alt="${alt}">${dedans}</div>`
const objet = (dessin, nom, ton, o = {}) => b(`objet ${ton} ${o.appelle ? 'appelle' : ''}`, `<span class="dessin">${dessin}</span><span>${nom}</span>${o.badge != null ? `<em>${o.badge}</em>` : ''}${o.point ? '<u></u>' : ''}`)
const tete = n => `<img class="tete-animal" src="images/${n}.webp" alt="">`
const nourrir = s => objet(D.gamelle, 'Nourrir', s === 'faim' ? 'tomate' : 'blanc', { badge: 3, appelle: s === 'faim' })
const pas = n => `<span class="pas">${LECONS.map((_, i) => `<i class="${i < n ? 'ok' : i === n ? 'la' : ''}"></i>`).join('')}</span>`

// La leçon ; faite : elle se calme, la suite reste possible mais ne réclame plus rien
const lecon = (s, o = {}) => s === 'fait'
  ? `<div class="lecon calme"><div><small>${D.iCheck} ${o.court ? 'Réussie' : 'Leçon 4 réussie'}</small><strong>${o.court ? 'À demain !' : 'C’est bon pour aujourd’hui'}</strong></div>${b('lien', 'Encore une', 'aria-label="Faire la leçon 5"')}</div>`
  : b('lecon', `<div><small>${D.drapeau} ${o.court ? 'Leçon 4 / 11' : 'Chapitre 1 · Leçon 4 / 11'}</small><strong>${LECONS[3]}</strong>${o.pas === false ? '' : pas(3)}</div><span class="va">${D.iArrowRight}</span>`)
const defi = () => `<div class="defi"><span class="dessin">${D.bombe}</span><p><strong>Inès te défie !</strong>La Bombe, 10 pièces</p>${b('oui', 'Voir')}</div>`
const inviter = () => b('inviter', `<span class="ic">${D.iUserPlus}</span><span><strong>Inviter quelqu’un</strong>Apprenez ensemble, chacun son animal</span>`)

// 1. La pièce entière (retenue par Glady) : la scène d'un bord à l'autre, tout est posé dessus. Pas de bulle d'humeur, les
// jauges la disent. Un seul bandeau à la fois, pour ce qu'elles ne disent pas ; il remplace l'objet qui ferait la même chose
const bandeau = (dessin, titre, sous, action) => `<div class="defi"><span class="dessin">${dessin}</span><p><strong>${titre}</strong>${sous}</p>${action ? b('oui', action) : ''}</div>`
const BANDEAUX = {
  defi: () => bandeau(D.bombe, 'Inès te défie !', 'La Bombe, 10 pièces', 'Voir'),
  fievre: () => bandeau(D.flacon, 'Mango a de la fièvre', 'Il te reste une trousse', 'Soigner'),
  farce: () => bandeau(D.farce, 'Mango panique !', 'Une farce d’Inès', 'Arrêter'),
  urgence: () => bandeau(D.rideau, 'Mango est coincé en haut !', 'Glisse le coussin sous lui. Plus que 42 min'),
}
const piece = s => scene('moi-plein', 'pleine') + `<div class="ecran">
  <div class="haut">${rond('iMenu', 'Menu')}<span class="droite">${s === 'seul' ? '' : `<button type="button" class="petit-objet" aria-label="${s === 'lettre' ? 'Boîte à lettres, une lettre à lire' : 'Boîte à lettres'}">${s === 'lettre' ? D.boite + '<em>1</em>' : D.boiteVide}</button><button type="button" class="petit-objet" aria-label="Bouclier : protégé des farces">${D.bouclier}</button>`}${pieces()}</span></div>
  ${jauges(s)}
  <div class="pousse"></div>
  ${s === 'urgence' ? '' : `<div class="cotes">${objet(D.fauteuil, 'Aménager', 'blanc')}<div class="cote">${s === 'fievre' ? '' : nourrir(s)}${s === 'seul' ? objet(`<span class="ic">${D.iUserPlus}</span>`, 'Inviter', 'blanc') : objet(tete('renard'), 'Inès', 'blanc', { point: true }) + (s === 'defi' ? '' : objet(D.bombe, 'Duels', 'blanc'))}</div></div>`}
  ${BANDEAUX[s]?.() ?? ''}
  <div class="socle">${lecon(s)}${b('ligne', `${D.iNotebookText}<span>Carnet</span><em>3 à revoir</em>${D.iChevronRight}`)}</div></div>`

// 2. Les onglets : une page par envie, l'accueil ne garde que Mango et la leçon
const ONG = { maison: ['iHouse', 'Maison'], apprendre: ['iBookOpen', 'Apprendre'], ensemble: ['iUsers', 'Ensemble'], boutique: ['iStore', 'Boutique'] }
const PAGES = {
  maison: s => scene('moi-carre', 'souple', `<div class="dans haut2">${bulle(s)}</div><div class="cote abs">${nourrir(s)}</div><div class="dans bas2">${jauges(s)}</div>`) + (s === 'defi' ? defi() : '') + lecon(s),
  apprendre: s => `<h3>Apprendre</h3>${lecon(s)}${b('ligne carte', `${D.iNotebookText}<span>Carnet, ${PHRASES} phrases</span><em>3 à revoir</em>${D.iChevronRight}`)}<ul class="liste">${LECONS.slice(4, 9).map((l, i) => `<li>${D.iLock}<span>${i + 5}</span>${l}</li>`).join('')}</ul>`,
  ensemble: s => `<h3>${s === 'seul' ? 'Ensemble' : 'Avec Inès'}</h3>` + (s === 'seul' ? inviter() : (s === 'defi' ? defi() : '') + scene('lui-carre', 'souple', `<div class="dans haut2"><p class="bulle">Biscuit va bien</p></div><div class="dans bas2 gestes">${objet(`<span class="ic">${D.iEye}</span>`, 'Espionner', 'blanc')}${objet(D.lettre, 'Lettre', 'blanc')}${objet(D.farce, 'Farces', 'blanc')}</div>`, 'Biscuit, le renard d’Inès, dans sa prairie') + `<div class="duo">${[['corde', 'Tir à la corde'], ['bombe', 'La Bombe']].map(([i, n]) => b('affiche', `<img src="images/affiche-${i}.webp" alt=""><span>${n}</span>`)).join('')}</div>`),
  boutique: () => `<h3>Boutique</h3><div class="rayon">${[['chat-saumon', 'Saumon', 10], ['chat-sardines', 'Sardines', 10], ['chat-gris-noeud-papillon', 'Nœud papillon', 60], ['chat-gris-pull-raye', 'Pull rayé', 90], ['chat-gris-globe', 'Globe', 80], ['chat-gris-fauteuil-club', 'Fauteuil', 150]].map(([i, n, p]) => b('article', `<img src="images/${i}.webp" alt=""><span>${n}</span><em><i class="jeton"></i>${p}</em>`)).join('')}</div>`,
}
const onglets = (s, id) => { const o = onglet[id] ?? 'maison'; return `<div class="ecran serre">
  <div class="haut">${rond('iMenu', 'Menu')}${pieces()}</div><div class="page">${PAGES[o](s)}</div>
  <div class="onglets" role="tablist">${Object.entries(ONG).map(([k, [ic, n]]) => b('ong', `${D[ic]}<span>${n}</span>${(k === 'ensemble' && s === 'defi') || (k === 'apprendre' && o !== k && s !== 'fait') ? `<u class="${k === 'ensemble' ? 'fort' : ''}"></u>` : ''}`, `role="tab" aria-selected="${k === o}" data-ong="${k}"`)).join('')}</div></div>` }

// 3. Les deux maisons : Inès au fond, moi devant
const maisons = s => `<div class="ecran sansmarge">
  ${s === 'seul' ? `<div class="voisin vide"><div class="haut">${rond('iMenu', 'Menu')}${pieces()}</div>${inviter()}</div>`
  : scene('lui-large', `voisin ${s === 'defi' ? 'allume' : ''}`, `<div class="haut">${rond('iMenu', 'Menu')}${pieces()}</div><p class="bulle ${s === 'defi' ? 'alerte' : ''}">${s === 'defi' ? 'Inès te défie !' : 'Biscuit va bien'}</p><div class="poignees">${s === 'defi' ? b('oui', 'Voir le défi') : b('puce', `${D.iEye} Espionner`) + b('puce', `<span class="mini">${D.bombe}</span> Duels`)}</div>`, 'Biscuit, le renard d’Inès, dans sa prairie')}
  ${scene('moi-carre', 'mienne', `<div class="dans haut2">${bulle(s)}</div><div class="cote abs">${nourrir(s)}</div><div class="dans bas2">${jauges(s)}</div>`)}
  <div class="pied">${lecon(s, { court: true })}${b('carre', `${D.iNotebookText}<span>Carnet</span><em>3</em>`)}</div></div>`

// 4. La journée : trois petites choses, dans l'ordre, et une vraie fin
const etape = (etat, titre, sous, dedans = '') => `<li class="${etat}"><i>${etat === 'ok' ? D.iCheck : ''}</i>${etat === 'la' && dedans ? dedans : `<button type="button"><strong>${titre}</strong>${sous}</button>`}</li>`
const journee = s => { const fini = s === 'fait', faim = s === 'faim'; return `<div class="ecran sansmarge">
  ${scene('moi-carre', 'tableau', `<div class="haut">${rond('iMenu', 'Menu')}${bulle(s)}${pieces()}</div><div class="dans bas2">${jauges(s)}</div>`)}
  <div class="feuille"><h3>${fini ? 'C’est bon pour aujourd’hui' : 'Aujourd’hui'}</h3>
  ${s === 'defi' ? defi() : ''}
  <ol>${faim ? etape('la', '', '', b('lecon urgence', `<div><small>Il reste 3 portions</small><strong>Nourrir Mango</strong></div><span class="dessin">${D.gamelle}</span>`)) : etape('ok', 'Nourrir Mango', 'Il a bien mangé')}
  ${fini ? etape('ok', LECONS[3], 'Leçon 4 réussie') : faim ? etape('', LECONS[3], 'Leçon 4 / 11') : etape('la', '', '', lecon(s, { court: true, pas: false }))}
  ${etape(fini ? 'ok' : '', 'Revoir mes phrases', fini ? '3 phrases revues' : '3 phrases dans le carnet')}</ol>
  ${fini ? b('large', 'Continuer quand même') : ''}
  ${s === 'seul' ? inviter() : `<div class="compagnie">${b('ami', `${tete('renard')}<span><strong>Inès</strong>Biscuit va bien</span>`)}${b('puce', `<span class="mini">${D.bombe}</span> Duels`)}</div>`}</div></div>` }

// 5. Le chemin : le chapitre se parcourt du doigt, Mango avance dessus
const chemin = s => { const n = s === 'fait' ? 4 : 3; return `<div class="ecran sansmarge">
  ${scene('moi-carre', 'mienne', `<div class="haut">${rond('iMenu', 'Menu')}${bulle(s)}${pieces()}</div><div class="cote abs">${nourrir(s)}</div><div class="dans bas2">${jauges(s)}</div>`)}
  ${s === 'defi' ? `<div class="marge">${defi()}</div>` : ''}
  <div class="sentier" tabindex="0" aria-label="Les leçons du chapitre 1"><svg viewBox="0 0 ${LECONS.length * 92} 96" style="width:${LECONS.length * 92}px" aria-hidden="true"><path d="M46 ${y(0)} ${LECONS.slice(1).map((_, i) => { const x = 46 + i * 92; return `C${x + 46} ${y(i)} ${x + 46} ${y(i + 1)} ${x + 92} ${y(i + 1)}` }).join(' ')}"/></svg>${LECONS.map((l, i) => `<span class="pierre ${i < n ? 'ok' : i === n ? 'la' : ''}" style="left:${46 + i * 92}px;top:${y(i)}px" title="${l}">${i < n ? D.iCheck : i === n ? tete('chat') : i + 1}</span>`).join('')}</div>
  <div class="marge suite">${s === 'fait' ? lecon(s) : `<div class="titre"><small>${D.drapeau} Chapitre 1 · Leçon 4 / 11</small><strong>${LECONS[3]}</strong></div>${b('large plein', 'Commencer')}`}
  <div class="trio">${b('puce', `${D.iNotebookText} ${PHRASES} phrases`)}${s === 'seul' ? b('puce', `${D.iUserPlus} Inviter`) : b('puce', `${tete('renard')} Inès`) + b('puce', `<span class="mini">${D.bombe}</span> Duels`)}</div></div></div>` }
function y(i) { return i % 2 ? 66 : 32 }

const V = [
  { id: 'piece', nom: 'La pièce entière', f: piece, idee: 'Mango prend tout l’écran. Le reste est posé dans sa pièce.',
    ou: [['En haut', 'menu, boîte à lettres, bouclier, pièces, puis les trois jauges'], ['Sur les côtés', 'nourrir, Inès et duels à droite, aménager à gauche'], ['En bas', 'la leçon, avec le carnet juste dessous']],
    gagne: ['Nourrir se fait en un toucher au lieu de deux.', 'L’écran « agrandi » disparaît : l’accueil est déjà en grand.', 'Une seule grande surface de couleur, la leçon : l’œil sait où aller.'],
    perd: ['Les tuiles Duels et Espionner deviennent de petits boutons.'], effort: 'Chantier moyen : l’écran agrandi existe déjà.' },
  { id: 'onglets', nom: 'Les onglets', f: onglets, idee: 'Une page par envie, et une barre en bas pour passer de l’une à l’autre. Touche les onglets pour essayer.',
    ou: [['Maison', 'Mango et la leçon du jour, rien d’autre'], ['Apprendre', 'le chapitre et le carnet'], ['Ensemble', 'la maison d’Inès, lettres, farces et duels'], ['Boutique', 'elle a enfin sa porte, à côté des autres']],
    gagne: ['Tout le monde connaît déjà ce geste.', 'Il reste de la place pour les prochaines nouveautés et les groupes à quatre.', 'L’accueil devient très calme.'],
    perd: ['Inès et Biscuit ne se voient plus à l’ouverture.', 'La barre prend de la hauteur sur toutes les pages, et rappelle beaucoup d’autres apps.'], effort: 'Gros chantier : toute la navigation change.' },
  { id: 'maisons', nom: 'Les deux maisons', f: maisons, idee: 'On ouvre Capy et on se voit tous les deux : Inès au fond, toi devant.',
    ou: [['En haut', 'la prairie de Biscuit, avec Espionner et Duels accrochés à sa maison'], ['Au milieu', 'ton salon, tes jauges, nourrir'], ['En bas', 'la leçon et le carnet, côte à côte']],
    gagne: ['Le lien entre vous deux est visible sans rien toucher.', 'Un défi se remarque tout de suite : c’est la maison d’Inès qui s’allume.', 'Chaque bouton est rangé chez la bonne personne.'],
    perd: ['Mango a moins de place qu’aujourd’hui.', 'Seul, la moitié haute sert surtout à inviter.', 'Biscuit serait une image : l’iPhone ne tient qu’une scène 3D à la fois.'], effort: 'Chantier moyen, plus délicat pour la mémoire.' },
  { id: 'journee', nom: 'La journée', f: journee, idee: 'Trois petites choses à faire, dans l’ordre, puis Capy te dit que c’est bon.',
    ou: [['En haut', 'Mango, son humeur et ses jauges'], ['Au centre', 'nourrir, la leçon, revoir ses phrases : seule la prochaine est en couleur'], ['En bas', 'Inès et les duels, à part, parce qu’ils ne sont pas à faire']],
    gagne: ['On ne se demande jamais par quoi commencer.', 'La journée a une vraie fin, sans série de jours à perdre.', 'Si Mango a faim, l’ordre change tout seul.'],
    perd: ['Capy peut ressembler à une liste de tâches.', 'C’est la version où l’on joue le moins avec Mango.'], effort: 'Chantier moyen : il faut suivre ce qui est fait dans la journée.' },
  { id: 'chemin', nom: 'Le chemin', f: chemin, idee: 'Tes leçons deviennent un sentier, et Mango avance dessus. Fais-le glisser du doigt.',
    ou: [['En haut', 'Mango dans son salon, nourrir, les jauges'], ['Au centre', 'le chapitre : ce qui est fait, où tu en es, ce qui arrive'], ['En bas', 'un gros bouton Commencer, puis carnet, Inès et duels']],
    gagne: ['On voit tout ce qu’on a déjà fait, et ce qui vient.', 'Le nombre de phrases apprises est sur l’accueil.', 'Le bouton Commencer est le plus grand des cinq.'],
    perd: ['Le sentier rappelle beaucoup Duolingo.', 'C’est l’écran le plus rempli, surtout sur un petit iPhone.'], effort: 'Chantier moyen.' },
]

const tel = (v, cl = '', situ = choix.situ) => { const [, w, h, st, sb] = TAILLES[choix.taille]; return `<div class="tel ${cl} ${choix.taille} v-${v.id}" data-v="${v.id}" style="--w:${w}px;--h:${h}px;--st:${st}px;--sb:${sb}px">${choix.taille === 'grand' ? '<span class="heure">9:41</span><span class="trait"></span>' : ''}${v.f(situ, v.id)}</div>` }
const $ = i => document.getElementById(i)
const centre = () => document.querySelectorAll('.sentier').forEach(e => { e.scrollLeft = e.querySelector('.la').offsetLeft - e.clientWidth / 2 })
// Plein écran : la maquette remplit le vrai téléphone. Trop peu de hauteur (barres de Safari) : elle rapetisse au lieu de couper
let plein = -1
function dessinePlein() {
  const e = $('plein'), v = V[plein]
  e.hidden = !v; document.body.classList.toggle('fige', !!v)
  if (!v) return
  const h = innerHeight - 52, w = Math.min(innerWidth, 440), z = Math.min(1, h / 667), H = h / z
  e.innerHTML = `<div class="tel ${H < 740 ? 'petit' : 'grand'} v-${v.id}" data-v="${v.id}" style="--w:${w / z}px;--h:${H}px;--st:4px;--sb:4px;zoom:${z}">${v.f(choix.situ, v.id)}</div>
  <div class="reglette"><button type="button" data-va="-1" aria-label="Précédent">${D.iChevronRight}</button><label for="p-situ"><span>${v.nom}</span><select id="p-situ" aria-label="Situation">${Object.entries(SITU).map(([k, n]) => `<option value="${k}" ${k === choix.situ ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button type="button" data-va="1" aria-label="Suivant">${D.iChevronRight}</button><button type="button" data-ferme>Fermer</button></div>`
}
function dessine() {
  document.documentElement.dataset.essai = choix.palette
  if (RETENU) { $('rang').innerHTML = Object.entries(SITU).map(([k, n]) => `<button type="button" class="vignette" data-situ="${k}"><div class="cadre" inert>${tel(V[0], 'mini-tel', k)}</div><b>${n}</b></button>`).join(''); dessinePlein(); return }
  const x = $('rang').scrollLeft
  $('rang').innerHTML = `<div class="vignette"><div class="cadre"><img src="images/actuel.webp" alt="L’accueil actuel de Capy"></div><b>Aujourd’hui</b></div>` + V.map(v => `<a class="vignette" href="#${v.id}"><div class="cadre" inert>${tel(v, 'mini-tel')}</div><b>${v.nom}</b></a>`).join('')
  $('rang').scrollLeft = x
  for (const v of V) document.querySelector(`#${v.id} .place`).innerHTML = tel(v)
  dessinePlein()
  centre()
}
$('barre').innerHTML = [...(RETENU ? [] : [['situ', 'Situation', SITU]]), ['taille', 'Téléphone', TAILLES], ['palette', 'Couleurs', PALETTES]].map(([k, n, o]) => `<label for="c-${k}">${n}<select id="c-${k}" data-k="${k}">${Object.entries(o).map(([id, t]) => `<option value="${id}">${Array.isArray(t) ? t[0] : t}</option>`).join('')}</select></label>`).join('')
if (!RETENU) $('fiches').innerHTML = V.map(v => `<section class="fiche" id="${v.id}"><div class="place"></div><div class="texte"><h2>${v.nom}</h2><p class="idee">${v.idee}</p><button type="button" class="essai" data-plein="${v.id}">Voir en plein écran</button>
  <h4>Où va chaque chose</h4><dl>${v.ou.map(([a, c]) => `<div><dt>${a}</dt><dd>${c}</dd></div>`).join('')}</dl>
  <div class="deux"><div><h4>Ce qu’on gagne</h4><ul>${v.gagne.map(g => `<li>${g}</li>`).join('')}</ul></div><div><h4>Ce qu’on perd</h4><ul>${v.perd.map(g => `<li>${g}</li>`).join('')}</ul></div></div><p class="effort">${v.effort}</p></div></section>`).join('')
$('barre').addEventListener('change', e => { choix[e.target.dataset.k] = e.target.value; dessine() })
document.addEventListener('click', e => { const o = e.target.closest('[data-ong]'); if (!o) return; onglet[o.closest('.tel').dataset.v] = o.dataset.ong; dessine() })
document.addEventListener('click', e => {
  const o = e.target.closest('[data-plein],[data-va],[data-ferme],[data-situ]'); if (!o) return
  const S = Object.keys(SITU), va = Number(o.dataset.va)
  if (o.dataset.situ) { choix.situ = o.dataset.situ; plein = 0 } else if (RETENU && va) choix.situ = S[(S.indexOf(choix.situ) + va + S.length) % S.length]; else
  if (o.dataset.plein) plein = V.findIndex(v => v.id === o.dataset.plein)
  else plein = o.dataset.va ? (plein + Number(o.dataset.va) + V.length) % V.length : -1
  dessine()
})
$('plein').addEventListener('change', e => { choix.situ = e.target.value; if ($('c-situ')) $('c-situ').value = choix.situ; dessine() })
addEventListener('keydown', e => { if (e.key === 'Escape' && plein >= 0) { plein = -1; dessine() } })
addEventListener('resize', () => { if (plein >= 0) { dessinePlein(); centre() } })
if (RETENU && innerWidth < 600) plein = 0 // sur un téléphone, tout de suite en grand
dessine()
window.addEventListener('load', centre)
}
