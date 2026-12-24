// La protection du navigateur (tools/csp.mjs) : les scripts d'index.html sont permis, le reste non
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { SUPABASE_URL } from '../config.js'
import { csp, politique } from '../tools/csp.mjs'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const regle = (p, nom) => p.split('; ').find(d => d.startsWith(nom + ' '))

test('les scripts écrits dans la page sont permis par leur empreinte, jamais tous', () => {
  const p = politique(html, SUPABASE_URL), s = regle(p, 'script-src')
  const scripts = [...html.replaceAll('\r\n', '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)]
  assert.ok(scripts.length)
  for (const [, code] of scripts) assert.ok(s.includes(createHash('sha256').update(code).digest('base64')))
  assert.ok(!/unsafe|\*|https?:/.test(s))
})

test('mêmes empreintes sous Windows et en ligne', () => {
  const lf = html.replaceAll('\r\n', '\n')
  assert.equal(politique(lf, SUPABASE_URL), politique(lf.replaceAll('\n', '\r\n'), SUPABASE_URL))
})

test("rien ne part ailleurs que chez Supabase, et la balise est posée avant tout script", () => {
  assert.equal(regle(politique(html, SUPABASE_URL), 'connect-src'), `connect-src 'self' blob: data: ${SUPABASE_URL} ${SUPABASE_URL.replace('https', 'wss')}`)
  const page = csp(SUPABASE_URL).transformIndexHtml.handler(html)
  assert.ok(page.indexOf('Content-Security-Policy') > 0 && page.indexOf('Content-Security-Policy') < page.indexOf('<script'))
})
