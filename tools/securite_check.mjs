// Contrôle de sécurité de Capy EN LIGNE (~20 s) : node tools/securite_check.mjs [chemin/.env]
// Se met à la place d'un inconnu puis d'un inscrit (compte de test B, .env) et vérifie que tout est fermé.
// Ne crée aucun compte ; laisse au plus 2 pièces au compte de test B. À relancer après une migration ou un réglage Supabase.
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL as U, SUPABASE_ANON_KEY as K } from '../config.js'

const SITE = 'https://grvdi243.github.io/Capy/'
const env = Object.fromEntries(readFileSync(process.argv[2] ?? '.env', 'utf8').split(/\r?\n/).filter(l => /^\w+=/.test(l))
  .map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
let rates = 0
const dit = (ok, quoi, detail = '') => { if (!ok) rates++; console.log(ok ? '✓' : '✗', quoi, ok ? '' : detail) }
const post = (chemin, corps, jeton) => fetch(U + chemin, { method: 'POST', body: JSON.stringify(corps),
  headers: { apikey: K, 'content-type': 'application/json', ...(jeton && { Authorization: `Bearer ${jeton}` }) } })

const { access_token: jeton } = await (await post('/auth/v1/token?grant_type=password', { email: env.CAPY_TEST_B_EMAIL, password: env.CAPY_TEST_PASSWORD })).json()
if (!jeton) throw new Error('connexion du compte de test impossible')
const rpc = async (f, corps = {}, j = jeton) => { const r = await post(`/rest/v1/rpc/${f}`, corps, j); return { ok: r.ok, corps: await r.json().catch(() => null) } }

// Les tables : toutes celles de schema.sql, pour un inconnu et pour un inscrit
const sql = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8')
const tables = [...new Set([...sql.matchAll(/create table (?:if not exists )?public\.(\w+)/g)].map(m => m[1]))]
const ouvertes = (await Promise.all(tables.flatMap(t => [K, jeton].map(async j => {
  const r = await fetch(`${U}/rest/v1/${t}?select=*&limit=1`, { headers: { apikey: K, ...(j !== K && { Authorization: `Bearer ${j}` }) } })
  return r.ok ? t : null
})))).filter(Boolean)
dit(!ouvertes.length, `${tables.length} tables fermées (inconnu et inscrit)`, ouvertes.join(', '))

dit(!(await rpc('get_state', {}, null)).ok, 'fonctions fermées sans connexion')
dit(!(await rpc('model_key', {}, null)).ok, 'clé des modèles fermée sans connexion')
dit(!(await rpc('claim_pushes')).ok, 'fonctions internes fermées aux inscrits')
dit((await post('/functions/v1/notify', { kind: 'tick' })).status === 401, 'notifications : le passage automatique exige son secret')

const pirate = 'https://example.com/controle-securite'
const pris = await rpc('save_push', { p_endpoint: pirate, p_p256dh: 'x', p_auth: 'x', p_lang: 'fr', p_tz: 'Europe/Brussels' })
if (pris.ok) await rpc('delete_push', { p_endpoint: pirate })
dit(!pris.ok, 'notifications : adresse inconnue refusée', '(migration 048)')

const pieces = async () => (await rpc('get_state')).corps.me.coins
await Promise.all(Array.from({ length: 10 }, () => rpc('get_state'))) // connexions déjà ouvertes : les appels partent vraiment ensemble
const avant = await pieces()
await Promise.all(Array.from({ length: 10 }, () => rpc('feed', { correct: 1 })))
const gagne = await pieces() - avant
dit(gagne <= 2, 'pièces : dix demandes en même temps, une seule récompense', `+${gagne} au lieu de 2 (migration 048)`)

// Adresse déjà inscrite : la réponse dit si le mot de passe serait accepté, sans créer de compte
const faible = await (await post('/auth/v1/signup', { email: env.CAPY_TEST_B_EMAIL, password: 'abc1234' })).json()
dit(faible.error_code === 'weak_password', 'mot de passe de 7 caractères refusé', '(Supabase → Authentication → Email)')
const vers = async url => (await fetch(`${U}/auth/v1/verify?token=faux&type=recovery&redirect_to=${encodeURIComponent(url)}`, { redirect: 'manual', headers: { apikey: K } })).headers.get('location') ?? ''
const ailleurs = await vers('https://example.com/')
dit(!ailleurs.startsWith('https://example.com'), 'liens des emails : pas de renvoi vers un autre site', ailleurs)
dit(ailleurs.startsWith(SITE), "adresse par défaut = l'app", `${ailleurs.split('#')[0]} (Supabase → URL Configuration → Site URL)`)

const sb = createClient(U, K)
const statut = await new Promise(r => { sb.channel('controle', { config: { private: false } }).subscribe(s => r(s)); setTimeout(() => r('?'), 8000) })
dit(statut === 'CHANNEL_ERROR', 'temps réel : canaux publics fermés', statut)

const page = await fetch(SITE + '?' + Date.now())
dit(page.headers.has('strict-transport-security'), 'site : HTTPS obligatoire')
dit((await page.text()).includes('Content-Security-Policy'), 'site : protection du navigateur (CSP) en place', '(pas encore en ligne)')
const fuites = (await Promise.all(['.env', '.git/config', 'config.js', 'supabase/schema.sql', 'models/compagnons/chat-gris.glb'].map(async f => (await fetch(SITE + f)).ok ? f : null))).filter(Boolean)
dit(!fuites.length, 'site : aucun fichier interne servi', fuites.join(', '))

console.log(rates ? `\n${rates} point(s) à régler` : '\nTout est fermé')
process.exit(rates ? 1 : 0)
