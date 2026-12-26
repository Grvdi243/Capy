// ============================================================
//  État global de l'app : état serveur (get_state), langue, toast,
//  leçons réussies, canal temps réel du couple.
//  L'écran se déduit de l'état (pas de routeur). Par-dessus l'accueil,
//  une « vue » : leçon, quiz, fin de quiz, duel, jeux, caméra, boutique, carnet.
// ============================================================
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, hasSession, joinPairChannel, LINK_ERROR, onPasswordRecovery, onSignedOut, onUser, RECOVERY_LINK, RESET_TOKEN, sessionUserId, signOut, verifyRecovery, type PairChannel } from '../lib/supabase'
import { LANG_KEY, TEXTS, initialLang, type Lang, type Texts } from '../lib/i18n'
import type { Duel, GameState, LessonProgress, Memory, MemoryNote, Notes, ShopItem } from '../lib/types'
import { envoieNotes, gardeNotes, lisNotes, recoisNotes, reprendNotes } from '../lib/notes'
import { loadMemory, noteReview as markReview, queueNotes, reviewedToday as reviewed, syncMemory as syncPhrases } from '../lib/memoire'
import { COURSES } from '../../js/lessons.js'
import { connues, visibleLessons } from '../../js/course.js'
import { apresReponse, apresSeance, nettoie, passentLaBarre } from '../../js/notes.js'
import { giftText } from '../lib/game'
import { playSfx } from '../../js/sfx.js'
import { debloqueVoix } from '../../js/voice.js'
import { refreshPush } from '../lib/push'
import { compteDisparu, oublieAppareil } from '../lib/compte'
import { prechauffer } from '../lib/modeles'
import { setOccupe } from '../lib/version'
import { envoieArrets, noterVue } from '../lib/carnet'
import { fermeUsage, ouvreUsage, suisEcran } from '../lib/usage'
import { envoi, leconFaite, noteJour, noteLecon, oublieQui, type Resultat } from '../lib/resultats'
import { nouvelle } from '../../js/inscription.js'
import { PREMIER, imageLa } from '../lib/films'
import { envoieLeDepart, monDepart, oublie as oublieInscription, reprend, type Inscription } from '../lib/inscription'
import { rencontreApresInscription } from '../lib/parole'
import { directionOf, precedente } from '../../js/nav.js'

export type ScreenName = 'loading' | 'auth' | 'reset' | 'conversation' | 'profile' | 'choose' | 'home'
export type ShopTab = ShopItem['kind']
// from : la page d'où l'on vient (rien : l'accueil) ; Retour, la croix et « Terminer » y ramènent (js/nav.js, useProvenance)
/** La fleur d'une séance finie ; places : pour chaque erreur à refaire, ses parts (js/fleur.js placesDe). */
export interface FleurFinie { n: number; justes: number[]; ratees: number[]; demis?: number[]; note?: number; places?: number[][] } // demis : parts ouvertes à moitié (demi-point) ; note : arrondie
export type View =
  | { kind: 'lesson'; from?: View; depart?: import('../lib/mouvement').Repere }
  // review : révision des leçons réussies (reviewOf : une seule ; erreurs : des exercices ratés à refaire, notee : leur leçon)
  // fleur, avant : ces erreurs viennent d'être faites, on retrouve la fleur de la leçon, ses trous et la note d'avant
  | { kind: 'quiz'; review?: boolean; reviewOf?: string; erreurs?: object[]; notee?: string; fleur?: FleurFinie; avant?: number; from?: View }
  // coins : pièces vraiment reçues (réponse du serveur), absent tant qu'on ne la connaît pas
  // rid : ce résultat, dans la file d'envoi ; settled : le serveur a répondu, le verdict est connu ; hors : pas de réseau, il est gardé
  // notee : la leçon dont on montre le niveau ; refait : on vient de refaire ses erreurs
  // avance, recu : la moitié payée à la pause (son envoi, ses pièces) ; paie : ce qu'il reste à payer, en unités de feed
  // fleur : celle qu'on vient de remplir ; avant : la note de la dernière fois (leçon entière déjà notée)
  | { kind: 'end'; rid: string; good: number; total: number; lessonId: string; review?: boolean; coins?: number; speech?: number; settled?: boolean; hors?: boolean; erreurs?: object[]; notee?: string; refait?: boolean; fleur: FleurFinie; avant?: number; avance?: string; recu?: number; paie?: number; from?: View }
  | { kind: 'duel'; duel: Duel }
  | { kind: 'games' }
  | { kind: 'spy'; write?: boolean; from?: View }   // write : une feuille est déjà sortie, pour lui écrire
  // le carnet : tout ce qu'on sait (lesson : une de ses leçons) ; chapitre, top : le chapitre ouvert et où on en était, au retour
  | { kind: 'savoir'; lesson?: string; chapitre?: number | null; top?: number; from?: View }
  | { kind: 'shop'; from?: View; tab?: ShopTab }   // tab : la sorte montrée d'abord (« À manger » sinon)
  | { kind: 'amenager'; from?: View } // l'accueil, en train de déplacer ses meubles (ouvert depuis la boutique)
  | { kind: 'invite' }   // liaison : créer ou saisir un code

type DuelListener = (event: string, payload: Record<string, unknown>) => void

export interface AppValue {
  state: GameState | null
  screen: ScreenName
  view: View | null
  setView: (v: View | null | ((current: View | null) => View | null)) => void
  navDir: 1 | -1 // sens du glissement entre écrans (js/nav.js)
  lang: Lang
  t: Texts
  setLang: (l: Lang) => void
  compte: string | null // l'identifiant du compte connecté : ce que l'appareil garde pour lui seul
  passed: Set<string>
  faites: Set<string> // celles qui sont derrière nous : réussies, ou déjà connues à l'inscription (js/course.js connues)
  setProgress: (list: LessonProgress[]) => void
  memory: Memory // la mémoire des phrases de la langue apprise (js/memoire.js)
  noteMemory: (notes: MemoryNote[]) => void
  syncMemory: () => void // envoie les réponses et relit le serveur, en silence
  notes: Notes // le niveau de chaque leçon essayée, dans la langue apprise (js/notes.js)
  noteSeance: (lesson: string, run: object) => void // une leçon faite en entier
  noteReponse: (step: object, ok: boolean, demi?: boolean) => void // une réponse en révision, ou une erreur refaite
  noteReview: () => void // la révision mélangée du jour est finie
  reviewedToday: () => boolean
  lessonToday: () => string | null // l'id de la leçon réussie aujourd'hui, sur cet appareil
  route: (s: GameState) => void
  finir: (r: Resultat) => Promise<void> // fin d'une séance : gardée sur l'appareil, puis envoyée
  renvoyer: () => Promise<void>
  payes: Record<string, number> // les pièces reçues pour chaque envoi, depuis l'ouverture de l'app
  refresh: () => Promise<void>
  afterLogin: () => Promise<void>
  logout: () => Promise<void>
  endRecovery: () => Promise<void> // nouveau mot de passe enregistré : on entre dans l'app
  inscription: { ins: Inscription; compte: string | null } | null // en cours : l'écran « conversation », avant tous les autres
  inscris: () => void // l'ouvrir, depuis la connexion
  finInscription: (entre: boolean, neuf?: boolean) => Promise<void> // entre : dans l'app ; sinon, retour à la connexion ; neuf : ce compte vient d'être créé
  toast: (msg: string) => void
  toastMsg: string | null
  curing: boolean // un soin est en cours d'envoi : pas d'autre geste, même si on change de cadre
  setCuring: (on: boolean) => void
  fail: (e: unknown) => void
  partnerOnline: boolean
  partnerBomb: boolean // ses appareils connaissent La Bombe (app à jour)
  notify: (event: string, payload?: Record<string, unknown>) => void
  onDuelPoint: (fn: DuelListener | null) => void
  leaveDuel: (id: string | null) => void
}

export const Ctx = createContext<AppValue | null>(null)

export function useApp() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp hors de AppProvider')
  return v
}

function screenOf(s: GameState | null, loggedIn: boolean): ScreenName {
  if (!loggedIn) return 'auth'
  if (!s) return 'loading'
  if (!s.me) return 'profile'
  // Chacun choisit son propre animal, seul ou lié ; un animal d'avant les compagnons choisit sa nouvelle apparence
  if (!s.my_pet || s.my_pet.look === null) return 'choose'
  return 'home'
}

// Jeux, caméra, boutique, Aménager et carnet sont « passifs » : on y laisse arriver les duels et les rafraîchissements
const PASSIVE = new Set<View['kind']>(['games', 'spy', 'shop', 'amenager', 'invite', 'savoir'])
// Messages d'une partie en cours : pour l'écran de jeu, jamais une relecture de tout l'état
const GAME_EVENTS = new Set(['point', 'bomb', 'pick', 'bomb_turn', 'taunt'])
const isBusy = (v: View | null) => Boolean(v && !PASSIVE.has(v.kind))

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState | null>(null)
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null)
  // Arrivé par le lien « mot de passe oublié » : choisir un nouveau mot de passe avant tout
  const [recovering, setRecovering] = useState(RECOVERY_LINK || Boolean(RESET_TOKEN))
  // L'inscription par l'animal : gardée sur l'appareil, elle reprend toute seule (src/lib/inscription.ts). Connecté ou non,
  // elle passe avant tout le reste : son compte n'est peut-être pas encore rempli
  const [inscription, setInscription] = useState<AppValue['inscription']>(null)
  const [view, setViewState] = useState<View | null>(null)
  const [navDir, setNavDir] = useState<1 | -1>(1)
  const [lang, setLangState] = useState<Lang>(initialLang)
  const [passed, setPassed] = useState<Set<string>>(new Set())
  const [depart, setDepart] = useState<string | null>(null)
  const [curing, setCuring] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [partnerOnline, setPartnerOnline] = useState(false)
  const [partnerBomb, setPartnerBomb] = useState(false)
  const toastTimer = useRef<number | undefined>(undefined)
  const viewRef = useRef<View | null>(null)
  const stateRef = useRef(state)
  const duelLeft = useRef<string | null>(null) // duel quitté exprès : ne pas y renvoyer
  const inviteHeard = useRef<string | null>(null) // invitation déjà annoncée par un son
  const t = TEXTS[lang]
  const tRef = useRef(t)
  const langRef = useRef(lang)
  useEffect(() => { tRef.current = t; langRef.current = lang }, [t, lang])

  // Une vue, ou une fonction de la vue actuelle (pour compléter une vue sans écraser celle où l'on est passé entre-temps)
  const setView = useCallback((v: View | null | ((current: View | null) => View | null)) => {
    const next = typeof v === 'function' ? v(viewRef.current) : v
    if (next?.kind === 'quiz') debloqueVoix() // on est dans le toucher qui ouvre l'exercice : ses voix pourront partir seules (iPhone)
    // Le carnet et ses leçons sont la même vue : là aussi, on avance ou on revient
    if (next?.kind !== viewRef.current?.kind || next?.kind === 'savoir') setNavDir(directionOf(viewRef.current, next))
    viewRef.current = next; setViewState(next)
  }, [])

  const toast = useCallback((msg: string) => {
    setToastMsg(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 4000)
  }, [])

  const fail = useCallback((e: unknown) => {
    console.error(e)
    const msg = e instanceof Error ? e.message : (e as { message?: string })?.message ?? String(e)
    toast(tRef.current.error + msg)
  }, [toast])

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(LANG_KEY, l)
    setLangState(l)
  }, [])

  const [gardees, setGardees] = useState<{ owner: string; notes: Notes } | null>(null)
  const setProgress = useCallback((list: LessonProgress[]) => {
    setPassed(new Set(list.filter(p => p.passed).map(p => p.lesson_id)))
    void sessionUserId().then(u => { if (u) setGardees({ owner: u, notes: recoisNotes(u, list) }) }).catch(() => {})
  }, [])

  // La mémoire des phrases : celle de l'appareil dès qu'on sait le compte et la langue apprise, puis ce qu'on
  // note ou synchronise. Déconnecté : vide
  const learning = state?.me?.learning
  const faites = useMemo<Set<string>>(() => (learning ? connues(COURSES[learning], passed, depart) : passed), [learning, passed, depart])
  const [userId, setUserId] = useState<string | null>(null)
  useEffect(() => onUser(setUserId), [])
  const owner = loggedIn ? userId : null
  const [noted, setNoted] = useState<{ owner: string; learning: string; memory: Memory } | null>(null)
  const memory = useMemo<Memory>(() => {
    if (!owner || !learning) return {}
    return noted && noted.owner === owner && noted.learning === learning ? noted.memory : loadMemory(owner, learning)
  }, [noted, owner, learning])
  const noteMemory = useCallback((notes: MemoryNote[]) => {
    if (owner && learning && notes.length) setNoted({ owner, learning, memory: queueNotes(owner, learning, notes) })
  }, [owner, learning])
  const syncMemory = useCallback(() => {
    if (!owner || !learning) return
    const lessons = COURSES[learning].lessons.filter((l: { id: string }) => passed.has(l.id))
    // Relue au retour : une réponse donnée pendant l'attente est déjà sur l'appareil
    void syncPhrases(owner, learning, lessons).then(() => {
      const memory = loadMemory(owner, learning)
      setNoted({ owner, learning, memory })
      // Anciennes leçons : les phrases ratées que cet appareil a retenues (une seule fois)
      const reprises = reprendNotes(owner, learning, COURSES[learning], lessons.map((l: { id: string }) => l.id), memory, Date.now())
      if (reprises) setGardees({ owner, notes: reprises })
    })
  }, [owner, learning, passed])
  // Le niveau des leçons : celles de la langue apprise, sans les erreurs que les leçons ne contiennent plus
  const notes = useMemo<Notes>(() => {
    if (!owner || !learning) return {}
    const toutes = gardees?.owner === owner ? gardees.notes : lisNotes(owner), course = COURSES[learning]
    return Object.fromEntries((visibleLessons(course) as { id: string }[]).filter(l => toutes[l.id]).map(l => [l.id, nettoie(toutes[l.id], course)]))
  }, [gardees, owner, learning])
  const noteSeance = useCallback((lesson: string, run: object) => {
    if (owner) setGardees({ owner, notes: gardeNotes(owner, { ...lisNotes(owner), [lesson]: apresSeance(run, Date.now()) }) })
  }, [owner])
  const noteReponse = useCallback((step: object, ok: boolean, demi = false) => {
    if (!owner || !learning) return
    const avant = lisNotes(owner), apres = apresReponse(avant, COURSES[learning], step, ok, Date.now(), demi) as Notes
    if (apres !== avant) setGardees({ owner, notes: gardeNotes(owner, apres) })
    // Réussie en refaisant ses erreurs : la leçon du jour est faite (l'accueil attend que le serveur la dise réussie)
    const reussie = passentLaBarre(avant, apres).find(id => !passed.has(id))
    if (reussie) noteJour(owner, reussie, Date.now())
  }, [owner, learning, passed])
  // Ce qui n'est pas encore parti ; 12 sur 15 atteint en refaisant ses erreurs réussit la leçon : la réponse le dit
  const partagerNotes = useCallback(async () => {
    const u = await sessionUserId().catch(() => null)
    const rows = u && await envoieNotes(u)
    if (rows) setProgress(rows)
  }, [setProgress])
  const noteReview = useCallback(() => { if (owner && learning) markReview(owner, learning) }, [owner, learning])
  // Relu à chaque affichage : à minuit, tout revient
  const reviewedToday = useCallback(() => Boolean(owner && learning && reviewed(owner, learning)), [owner, learning])
  const lessonToday = useCallback(() => (owner ? leconFaite(owner) : null), [owner])
  // À l'ouverture (progression chargée), quand une leçon est réussie, et au retour au premier plan
  useEffect(() => {
    syncMemory()
    const onVisible = () => { if (!document.hidden) syncMemory() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [syncMemory])

  const route = useCallback(function routeTo(s: GameState) {
    if (s.duel && !s.duel.received_at) s.duel.received_at = Date.now() // pour corriger server_now plus tard
    if (!s.me) {
      // Compte créé avant la conversation, profil pas encore enregistré : effacé seulement une fois la réponse là
      const pending = JSON.parse(localStorage.getItem('pending_profile') || 'null')
      if (pending) {
        api.register(pending.name, pending.learning).then(r => { localStorage.removeItem('pending_profile'); routeTo(r) }, fail)
        return
      }
    }
    setState(s)
    // L'autre me défie : petite sonnerie, une fois par invitation
    if (s.duel?.status === 'pending' && !s.duel.challenger && s.duel.id !== inviteHeard.current) {
      inviteHeard.current = s.duel.id
      playSfx('invite')
    }
    if (isBusy(viewRef.current) || !s.my_pet) return // ne pas interrompre une leçon, un quiz ou un duel
    const d = s.duel
    if (d?.status === 'done' && d.result && !localStorage.getItem(`duel_seen_${d.id}`)) {
      localStorage.setItem(`duel_seen_${d.id}`, '1') // une seule fois par partie, même après rechargement
      const gift = giftText(d, tRef.current, langRef.current, s.my_pet?.species, s.partner_pet?.species, s.partner?.name ?? '')
      if (d.game === 'bomb' && d.result === 'draw') toast(`${tRef.current.bombDraw}. ${tRef.current.bombRefund}`)
      else toast(`${tRef.current.duelResult[d.result]} ${d.my_score} – ${d.their_score}${gift ? ` · ${gift}` : ''}`)
    }
    // Un duel vient de démarrer (accepté par l'autre) : on y va, sauf si on l'a quitté exprès
    if (d?.status === 'live' && d.id !== duelLeft.current && d.ends_at &&
        Date.parse(d.ends_at) > Date.parse(d.server_now) + (Date.now() - (d.received_at ?? Date.now()))) {
      setView({ kind: 'duel', duel: d })
    }
  }, [fail, setLang, setView, toast])

  useEffect(() => { setOccupe(view !== null || inscription !== null) }, [view, inscription]) // mise à jour de l'app : seulement depuis l'accueil

  const lastRefresh = useRef(0)
  const refresh = useCallback(async () => {
    lastRefresh.current = Date.now()
    try {
      const s = await api.state()
      if (!s.me && !localStorage.getItem('pending_profile') && await compteDisparu()) { await oublieAppareil(); return }
      route(s)
    } catch (e) { fail(e) }
  }, [route, fail])

  const loadProgress = useCallback(async () => {
    try {
      // Le départ en même temps : sinon la carte montrerait la leçon 1 un instant. Pas encore dans la base : la leçon 1
      const [liste, id] = await Promise.all([api.progress(), monDepart().catch(() => null)])
      setDepart(id); setProgress(liste)
    } catch (e) { fail(e) }
  }, [setProgress, fail])

  // Résultats des séances (js/resultats.js) : l'écran de fin se complète à mesure que le serveur répond
  const surFin = useCallback((rid: string | null, plus: Partial<Extract<View, { kind: 'end' }>>) => {
    setView(v => (v?.kind === 'end' && (rid === null ? v.coins === undefined : v.rid === rid) ? { ...v, ...plus } : v))
  }, [setView])
  const [payes, setPayes] = useState<Record<string, number>>({})
  const renvoyer = useCallback(async () => {
    surFin(null, { hors: false })
    try {
      await envoieLeDepart()
      await envoi.envoyer({
        progres: (r, liste) => { noteLecon(r); setProgress(liste as LessonProgress[]); surFin(r.id, { settled: true }) },
        paye: (r, s: GameState) => {
          const coins = Math.max(0, (s.me?.coins ?? 0) - (stateRef.current?.me?.coins ?? 0))
          route(s)
          setPayes(p => ({ ...p, [r.id]: coins }))
          const v = viewRef.current
          if (v?.kind === 'end' && v.rid === r.id) surFin(r.id, { coins })
          else if (v?.kind === 'quiz' || (v?.kind === 'end' && v.avance === r.id)) return // la moitié d'une leçon : la pause et la fin le montrent
          else if (Date.now() - (r as Resultat & { at: number }).at > 30_000) toast(tRef.current.lateResult(coins)) // parti en retard : on le dit
        },
        refuse: (_, e) => fail(e),
      })
    } catch (e) { console.error(e); surFin(null, { hors: true }) }
  }, [surFin, setProgress, route, toast, fail])
  const finir = useCallback(async (r: Resultat) => { await envoi.garder(r); void partagerNotes(); await renvoyer() }, [renvoyer, partagerNotes])
  useEffect(() => {
    if (!loggedIn) return
    const reprendre = () => { if (!document.hidden && stateRef.current) { void renvoyer(); void partagerNotes() } }
    window.addEventListener('online', reprendre)
    document.addEventListener('visibilitychange', reprendre)
    return () => { window.removeEventListener('online', reprendre); document.removeEventListener('visibilitychange', reprendre) }
  }, [loggedIn, renvoyer, partagerNotes])

  const afterLogin = useCallback(async () => {
    setNavDir(1)
    setLoggedIn(true)
    await loadProgress() // sinon la leçon en cours repartirait de la 1re après connexion
    await refresh()
    void renvoyer() // un résultat resté sur l'appareil (réseau coupé, app fermée)
    void partagerNotes()
  }, [loadProgress, refresh, renvoyer, partagerNotes])

  // ---------- Canal temps réel du couple (présence + messages du duel) ----------
  const channel = useRef<PairChannel | null>(null)
  const channelGen = useRef(0)     // change à la fermeture : un canal encore en connexion sera fermé à son arrivée
  const duelListener = useRef<DuelListener | null>(null)
  const topic = state?.duel_topic ?? null

  useEffect(() => {
    if (!topic) return
    const gen = ++channelGen.current
    let ch: PairChannel | null = null
    joinPairChannel(topic, {
      onOnline: (on, bomb) => { setPartnerOnline(on); setPartnerBomb(bomb) },
      onMessage: (event, payload) => {
        if (GAME_EVENTS.has(event)) { duelListener.current?.(event, payload); return }
        if (event === 'decline') toast(tRef.current.duelCancelled)
        refresh() // invite / start / decline : on relit l'état serveur
      },
    }).then(
      c => { if (gen !== channelGen.current) { c.leave(); return } ch = c; channel.current = c },
      e => { if (gen === channelGen.current) fail(e) },
    )
    return () => {
      channelGen.current++
      ch?.leave()
      channel.current = null
      setPartnerOnline(false)
    }
  }, [topic, refresh, fail, toast])

  const notify = useCallback((event: string, payload: Record<string, unknown> = {}) => {
    channel.current?.send(event, payload)
  }, [])
  const onDuelPoint = useCallback((fn: DuelListener | null) => { duelListener.current = fn }, [])
  const leaveDuel = useCallback((id: string | null) => { duelLeft.current = id }, [])

  // Fin de session : on bascule tout de suite sur la connexion, mais l'état n'est vidé qu'après la
  // sortie animée de l'écran précédent, qui le lit encore pendant son animation (sinon : il plante,
  // et toute l'app avec lui → écran blanc). Pas de vidage si on s'est reconnecté entre-temps.
  const loggedInRef = useRef(loggedIn)
  useEffect(() => { loggedInRef.current = loggedIn }, [loggedIn])
  const endSession = useCallback(() => {
    fermeUsage()
    oublieQui()
    setView(null)
    setNavDir(-1)
    setLoggedIn(false)
    window.setTimeout(() => { if (!loggedInRef.current) { setState(null); setPassed(new Set()); setDepart(null) } }, 800)
  }, [setView])

  const inscris = useCallback(async () => {
    const ins = reprend(null) ?? nouvelle(Date.now())
    await imageLa(ins.rep.look ?? PREMIER, ['choix', 'reveil'].includes(ins.etape) ? 'dort' : 'parle')
    setNavDir(1); setInscription({ ins, compte: null })
  }, [])
  const finInscription = useCallback(async (entre: boolean, neuf = false) => {
    if (neuf) await rencontreApresInscription()
    oublieInscription(await sessionUserId().catch(() => null))
    if (entre) await afterLogin() // l'écran d'après est prêt : il prend la suite sans passer par la connexion
    else setNavDir(-1)
    setInscription(null)
  }, [afterLogin])

  const logout = useCallback(async () => {
    try { await signOut() } finally { endSession() }
  }, [endSession])

  // Démarrage : une seule fois. Sans réseau, on ne sait pas encore si on est connecté :
  // on reste sur le chargement et on réessaie (2 s, 4 s… jusqu'à 15 s, ou dès que le réseau revient),
  // au lieu d'envoyer sur l'écran de connexion une personne toujours connectée.
  useEffect(() => {
    let timer: number | undefined
    let stopped = false
    let wait = 2000
    const attempt = () => {
      clearTimeout(timer)
      if (stopped) return
      hasSession().then(
        async ok => {
          if (stopped) return
          stopped = true
          const compte = ok ? await sessionUserId().catch(() => null) : null
          const ins = RECOVERY_LINK || RESET_TOKEN ? null : reprend(compte) // on répondait à ses questions : on continue
          if (ins) setInscription({ ins, compte })
          if (!ok) setLoggedIn(false)
          else if (!ins) void afterLogin()
        },
        () => { if (!stopped) { timer = window.setTimeout(attempt, wait); wait = Math.min(wait * 2, 15_000) } },
      )
    }
    // Lien de notre email : valider le jeton d'abord (session de récupération), puis démarrer
    if (RESET_TOKEN) {
      verifyRecovery(RESET_TOKEN).then(attempt, () => { setRecovering(false); toast(tRef.current.linkExpired); attempt() })
    } else attempt()
    window.addEventListener('online', attempt)
    // Session vraiment terminée (refusée par le serveur) : retour propre à la connexion
    const unsubscribe = onSignedOut(endSession)
    const unRecovery = onPasswordRecovery(() => setRecovering(true))
    if (LINK_ERROR) toast(tRef.current.linkExpired)
    return () => { stopped = true; clearTimeout(timer); window.removeEventListener('online', attempt); unsubscribe(); unRecovery() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Délié (ou l'autre n'a pas encore d'animal) : on ne reste pas sur un écran qui demande l'autre
  const needsPartner = view?.kind === 'games' || view?.kind === 'spy' || view?.kind === 'duel'
  useEffect(() => {
    if (state && !state.partner_pet && needsPartner) setView(null)
  }, [state, needsPartner, setView])

  const screen: ScreenName = recovering && loggedIn ? 'reset' : inscription ? 'conversation' : loggedIn === null ? 'loading' : screenOf(state, loggedIn)
  const ecran = view ? (view.kind === 'duel' ? `duel:${view.duel.game ?? 'tug'}` : view.kind) : screen
  const suivi = view?.kind === 'quiz' && view.review ? 'review' : view?.kind === 'duel' ? 'duel' : ecran
  useEffect(() => { suisEcran(suivi) }, [suivi]) // où passe leur temps, si on a dit oui
  useEffect(() => { noterVue(ecran) }, [ecran]) // carnet de bord : où l'on était si la page s'arrête d'un coup
  const endRecovery = useCallback(async () => { setRecovering(false); await afterLogin() }, [afterLogin])

  // Rafraîchir au retour dans l'app, et régulièrement (sauf pendant leçon / quiz / duel) :
  // toutes les 5 s sur la vue Inviter et avec une invitation en attente, toutes les 60 s sur l'accueil
  const screenRef = useRef(screen)
  useEffect(() => { screenRef.current = screen; stateRef.current = state }, [screen, state])
  useEffect(() => {
    const onVisible = () => { if (!document.hidden && stateRef.current) refresh() }
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(() => {
      const sc = screenRef.current
      if (document.hidden || !stateRef.current || isBusy(viewRef.current)) return
      if (sc !== 'home') return
      // 5 s sur la vue Inviter (on attend que l'autre saisisse le code) et avec une invitation de duel en attente
      const every = viewRef.current?.kind !== 'invite' && stateRef.current.duel?.status !== 'pending' ? 60_000 : 5_000
      if (Date.now() - lastRefresh.current < every) return
      refresh()
    }, 5_000)
    return () => { document.removeEventListener('visibilitychange', onVisible); clearInterval(timer) }
  }, [refresh])

  // La langue du document suit l'interface
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  // Notifications : à chaque ouverture (connecté), reprendre l'abonnement de cet appareil (iOS peut le perdre)
  const hasMe = Boolean(state?.me)
  // Pendant que le logo s'écrit : l'animal et sa pièce se téléchargent déjà, l'accueil n'attend plus
  const pet = state?.my_pet
  const petKey = pet?.look !== null && pet ? `${pet.species}:${pet.look ?? ''}` : ''
  useEffect(() => {
    if (!petKey) return
    const [species, look] = petKey.split(':')
    prechauffer(species, look)
  }, [petKey])
  useEffect(() => { if (hasMe) refreshPush(lang) }, [hasMe, lang])
  useEffect(() => { if (hasMe) void envoieArrets() }, [hasMe])
  useEffect(() => { if (hasMe && owner) void ouvreUsage(owner) }, [hasMe, owner])
  // Urgences : l'heure de l'urgence du jour est celle de mon fuseau (migration 013 ; sans elle, l'appel échoue en silence).
  // set_tz note aussi que l'app est ouverte (018) : pas de rappel pendant qu'on s'en sert. À l'ouverture,
  // au retour au premier plan et toutes les 5 min tant qu'elle est visible.
  useEffect(() => {
    if (!hasMe) return
    const ping = () => { if (!document.hidden) api.setTz(Intl.DateTimeFormat().resolvedOptions().timeZone).catch(() => {}) }
    ping()
    document.addEventListener('visibilitychange', ping)
    const timer = window.setInterval(ping, 5 * 60_000)
    return () => { document.removeEventListener('visibilitychange', ping); clearInterval(timer) }
  }, [hasMe])

  const value = useMemo<AppValue>(() => ({
    state, screen, view, setView, navDir, lang, t, setLang, compte: owner, passed, faites, setProgress, memory, noteMemory, syncMemory, notes, noteSeance, noteReponse, noteReview, reviewedToday, lessonToday, route, finir, renvoyer, payes, refresh, afterLogin, logout, endRecovery, inscription, inscris, finInscription,
    toast, toastMsg, curing, setCuring, fail, partnerOnline, partnerBomb, notify, onDuelPoint, leaveDuel,
  }), [state, screen, view, setView, navDir, lang, t, setLang, owner, passed, faites, setProgress, memory, noteMemory, syncMemory, notes, noteSeance, noteReponse, noteReview, reviewedToday, lessonToday, route, finir, renvoyer, payes, refresh, afterLogin, logout, endRecovery, inscription, inscris, finInscription,
    toast, toastMsg, curing, fail, partnerOnline, partnerBomb, notify, onDuelPoint, leaveDuel])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** D'où vient cet écran, et de quoi y retourner. Fixé à son arrivée : un second toucher pendant qu'il s'en va ne recule pas de deux pages. */
export function useProvenance() {
  const { view, setView } = useApp()
  const [from] = useState(() => precedente(view) as View | null)
  return { from: from ?? undefined, retour: useCallback(() => setView(from), [from, setView]) }
}

// Exécute une action asynchrone avec un état « en cours » et l'erreur en toast
export function useAction() {
  const { fail } = useApp()
  const [busy, setBusy] = useState(false)
  const run = useCallback(async (fn: () => Promise<unknown>) => {
    setBusy(true)
    try { await fn() } catch (e) { fail(e) } finally { setBusy(false) }
  }, [fail])
  return { busy, run }
}
