import test from 'node:test'
import assert from 'node:assert/strict'
import { COURSES } from '../../js/lessons.js'
import { visibleLessons } from '../../js/course.js'
import { corrige, lexiqueDe } from './dictee.js'
const items = k => visibleLessons(COURSES[k]).flatMap(l => l.items), lex = Object.fromEntries(['espagnol', 'lingala', 'anglais'].map(k => [k, lexiqueDe(items(k).map(i => i.t))]))
const juge = (k, t, d) => corrige(items(k).find(i => i.t === t), d, lex[k]), etats = r => r.mots.map(m => m.etat).join(' ')

test('chaque phrase écrite sans accent, sans majuscule ni ponctuation est juste', () => {
  for (const k of Object.keys(lex)) for (const it of items(k).filter(i => !i.t.includes('/'))) {
    const d = it.t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[¿?¡!.,'’]/g, '')
    assert.ok(corrige(it, d, lex[k]).ok, it.t); assert.ok(corrige(it, it.t, lex[k]).mots.every(m => m.etat === 'juste'), it.t)
  }
})
test('un accent oublié est juste, et montré', () => { const r = juge('espagnol', '¿Cómo estás?', 'como estas'); assert.ok(r.ok); assert.equal(etats(r), 'accent accent') })
test('la grammaire reste stricte', () => {
  assert.equal(juge('lingala', 'Nazali awa', 'ozali awa').ok, false)
  assert.equal(juge('lingala', 'Nazali awa', 'azali awa').ok, false)
  assert.equal(juge('espagnol', 'Estoy en casa', 'esta en casa').ok, false)
  assert.equal(juge('espagnol', 'Estoy cansado', 'estoy cansada').ok, false) // on entend « cansado »
  assert.equal(juge('espagnol', 'Quiero comer', 'quiere comer').ok, false)
})
test('une lettre de travers au milieu d’un mot long passe, deux non', () => {
  assert.equal(etats(juge('lingala', 'Matondo mingi', 'matodo mingi')), 'frappe juste')
  assert.equal(juge('lingala', 'Matondo mingi', 'matdo mingi').ok, false)
  assert.equal(juge('anglais', 'Good morning', 'good mornign').ok, false) // la fin du mot
  assert.equal(juge('anglais', 'Good morning', 'good moring').ok, true)
})
test('apostrophes et forme longue en anglais', () => { for (const d of ['im tired', 'I’m tired', "I'm tired", 'I am tired']) assert.ok(juge('anglais', "I'm tired", d).ok, d) })
test('un mot manquant ou en trop : faux, les autres restent justes', () => {
  assert.equal(etats(juge('espagnol', 'Estoy en casa', 'estoy casa')), 'juste faux juste')
  assert.equal(juge('espagnol', 'Tengo hambre', 'tengo mucha hambre').ok, false)
  assert.equal(juge('espagnol', 'Tengo hambre', '').ok, false)
})
test('mots collés ou coupés', () => { assert.ok(juge('lingala', 'Yaka awa', 'yakaawa').ok); assert.ok(juge('espagnol', 'Tengo hambre', 'ten go hambre').ok) })
