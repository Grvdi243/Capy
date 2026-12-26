// Notifications (Web Push) : abonnement de cet appareil, enregistré côté serveur (save_push).
// L'envoi se fait dans l'Edge Function `notify` (supabase/functions/notify). Service worker : public/sw.js.
// iPhone : seulement si Capy est ajouté à l'écran d'accueil (iOS 16.4+), et la permission
// doit être demandée au toucher (pas d'attente avant Notification.requestPermission).
import { VAPID_PUBLIC_KEY } from '../../config.js'
import { api } from './supabase'
import { isIos, standalone } from './appareil'
import type { Lang } from './i18n'
import { proposeNotifs } from '../../js/notifs.js'

const KEY = 'notify' // '1' : l'utilisateur les a activées sur cet appareil
const LATER = 'notify_later' // « Plus tard » sur l'accueil : quand (ms)
const SW_URL = import.meta.env.BASE_URL + 'sw.js'

export const pushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
// Sur iPhone dans Safari (pas encore sur l'écran d'accueil) : il faut d'abord l'installer
export const needsInstall = () => isIos() && !standalone()
export const pushDenied = () => 'Notification' in window && Notification.permission === 'denied'
export const pushEnabled = () =>
  pushSupported() && localStorage.getItem(KEY) === '1' && Notification.permission === 'granted'

// L'accueil les propose-t-il ? (fiche NotifySheet)
export const askPush = (lecon: boolean) => proposeNotifs({
  lecon,
  possible: pushSupported() && !needsInstall(),
  permission: 'Notification' in window ? Notification.permission : 'denied',
  choix: localStorage.getItem(KEY),
  plusTard: Number(localStorage.getItem(LATER)) || 0,
  maintenant: Date.now(),
})
export const laterPush = () => localStorage.setItem(LATER, String(Date.now()))

function keyBytes(b64url: string) {
  const b64 = (b64url + '='.repeat((4 - (b64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(b64), c => c.charCodeAt(0))
}

// Abonne cet appareil (ou reprend l'abonnement existant) et l'envoie au serveur, avec la langue et le fuseau
async function subscribe(lang: Lang) {
  const reg = await navigator.serviceWorker.register(SW_URL, { scope: import.meta.env.BASE_URL })
  await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription())
    ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }))
  const json = sub.toJSON()
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Brussels'
  await api.savePush(sub.endpoint, json.keys?.p256dh ?? '', json.keys?.auth ?? '', lang, tz)
}

// Au toucher de l'interrupteur. Renvoie false si la permission est refusée.
export async function enablePush(lang: Lang) {
  const permission = await Notification.requestPermission() // en premier : règle iPhone (geste)
  if (permission !== 'granted') return false
  await subscribe(lang)
  localStorage.setItem(KEY, '1')
  api.testPush().catch(() => {}) // une vraie notification tout de suite : la preuve qu'elles arrivent sur ce téléphone
  return true
}

export async function disablePush() {
  localStorage.setItem(KEY, '0')
  const reg = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL)
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  await api.deletePush(sub.endpoint).catch(() => {}) // hors ligne : le serveur l'effacera au premier échec d'envoi
  await sub.unsubscribe()
}

// À chaque ouverture : iOS peut perdre l'abonnement, et la langue ou le fuseau ont pu changer
export function refreshPush(lang: Lang) {
  if (pushEnabled()) subscribe(lang).catch(() => {})
}
