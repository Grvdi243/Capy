// ============================================================
//  État global de l'app : état serveur (get_state), langue, toast,
//  leçons réussies. L'écran affiché se déduit de l'état (pas de routeur).
// ============================================================
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, hasSession, signOut } from '../lib/supabase'
import { TEXTS, initialLang, type Lang, type Texts } from '../lib/i18n'
import type { GameState, LessonProgress } from '../lib/types'

export type ScreenName = 'loading' | 'auth' | 'profile' | 'pair' | 'choose' | 'waiting' | 'home'

interface AppValue {
  state: GameState | null
  screen: ScreenName
  lang: Lang
  t: Texts
  setLang: (l: Lang) => void
  passed: Set<string>
  setProgress: (list: LessonProgress[]) => void
  route: (s: GameState) => void
  refresh: () => Promise<void>
  afterLogin: () => Promise<void>
  logout: () => Promise<void>
  toast: (msg: string) => void
  toastMsg: string | null
  fail: (e: unknown) => void
  learningChoice: (learning: 'lingala' | 'espagnol') => void
}

const Ctx = createContext<AppValue | null>(null)

export function useApp() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp hors de AppProvider')
  return v
}

function screenOf(s: GameState | null, loggedIn: boolean): ScreenName {
  if (!loggedIn) return 'auth'
  if (!s) return 'loading'
  if (!s.me) return 'profile'
  if (!s.partner) return 'pair'
  if (!s.partner_pet) return 'choose'
  if (!s.my_pet) return 'waiting'
  return 'home'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState | null>(null)
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null)
  const [lang, setLangState] = useState<Lang>(initialLang)
  const [passed, setPassed] = useState<Set<string>>(new Set())
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)
  const t = TEXTS[lang]

  const toast = useCallback((msg: string) => {
    setToastMsg(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 4000)
  }, [])

  const fail = useCallback((e: unknown) => {
    console.error(e)
    const msg = e instanceof Error ? e.message : (e as { message?: string })?.message ?? String(e)
    toast(TEXTS[lang].error + msg)
  }, [lang, toast])

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem('lang', l)
    setLangState(l)
  }, [])

  // À l'inscription, avant tout choix explicite : qui apprend le lingala parle espagnol
  const learningChoice = useCallback((learning: 'lingala' | 'espagnol') => {
    if (!localStorage.getItem('lang')) setLangState(learning === 'lingala' ? 'es' : 'fr')
  }, [])

  const setProgress = useCallback((list: LessonProgress[]) => {
    setPassed(new Set(list.filter(p => p.passed).map(p => p.lesson_id)))
  }, [])

  const route = useCallback(function routeTo(s: GameState) {
    if (s.duel && !s.duel.received_at) s.duel.received_at = Date.now() // pour corriger server_now plus tard
    if (s.me && !localStorage.getItem('lang')) setLang(s.me.learning === 'lingala' ? 'es' : 'fr')
    if (!s.me) {
      // Compte créé mais profil pas encore enregistré
      const pending = JSON.parse(localStorage.getItem('pending_profile') || 'null')
      if (pending) {
        localStorage.removeItem('pending_profile')
        api.register(pending.name, pending.learning).then(routeTo, fail)
        return
      }
    }
    setState(s)
  }, [fail, setLang])

  const lastRefresh = useRef(0)
  const refresh = useCallback(async () => {
    lastRefresh.current = Date.now()
    try { route(await api.state()) } catch (e) { fail(e) }
  }, [route, fail])

  const loadProgress = useCallback(async () => {
    try { setProgress(await api.progress()) } catch (e) { fail(e) }
  }, [setProgress, fail])

  const afterLogin = useCallback(async () => {
    setLoggedIn(true)
    await loadProgress() // sinon la leçon en cours repartirait de la 1re après connexion
    await refresh()
  }, [loadProgress, refresh])

  const logout = useCallback(async () => {
    await signOut()
    setState(null)
    setPassed(new Set())
    setLoggedIn(false)
  }, [])

  // Démarrage
  useEffect(() => {
    hasSession()
      .then(ok => (ok ? afterLogin() : setLoggedIn(false)))
      .catch(e => { fail(e); setLoggedIn(false) })
    // Une seule fois au démarrage
  }, [])

  const screen: ScreenName = loggedIn === null ? 'loading' : screenOf(state, loggedIn)

  // Rafraîchir au retour dans l'app, et régulièrement :
  // toutes les 5 s sur les écrans d'attente (et invitation en attente), toutes les 60 s sur l'accueil
  const screenRef = useRef(screen)
  const stateRef = useRef(state)
  useEffect(() => { screenRef.current = screen; stateRef.current = state }, [screen, state])
  useEffect(() => {
    const onVisible = () => { if (!document.hidden && stateRef.current) refresh() }
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(() => {
      const sc = screenRef.current
      if (document.hidden || !stateRef.current || !['pair', 'choose', 'waiting', 'home'].includes(sc)) return
      if (sc === 'choose') return
      const every = sc === 'home' && stateRef.current.duel?.status !== 'pending' ? 60_000 : 5_000
      if (Date.now() - lastRefresh.current < every) return
      refresh()
    }, 5_000)
    return () => { document.removeEventListener('visibilitychange', onVisible); clearInterval(timer) }
  }, [refresh])

  // La langue du document suit l'interface
  useEffect(() => { document.documentElement.lang = lang }, [lang])

  const value = useMemo<AppValue>(() => ({
    state, screen, lang, t, setLang, passed, setProgress, route, refresh, afterLogin, logout,
    toast, toastMsg, fail, learningChoice,
  }), [state, screen, lang, t, setLang, passed, setProgress, route, refresh, afterLogin, logout, toast, toastMsg, fail, learningChoice])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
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
