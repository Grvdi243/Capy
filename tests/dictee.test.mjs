import test from 'node:test'
import assert from 'node:assert/strict'
import { COURSES } from '../js/lessons.js'
import { visibleLessons } from '../js/course.js'
import { corrige, lexiqueDe } from '../js/dictee.js'
import { nombreFr } from '../js/chiffres.js'
const items = k => visibleLessons(COURSES[k]).flatMap(l => l.items), lex = Object.fromEntries(['espagnol', 'lingala', 'anglais'].map(k => [k, lexiqueDe(items(k).map(i => i.t))]))
const juge = (k, t, d) => corrige(items(k).find(i => i.t === t), d, lex[k]), etats = r => r.mots.map(m => m.etat).join(' ')

test('sans majuscule ni ponctuation : le point entier ; sans accent ni apostrophe : juste, un demi-point', () => {
  for (const k of Object.keys(lex)) for (const it of items(k).filter(i => !i.t.includes('/'))) {
    const d = it.t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[¿?¡!.,'’]/g, '')
    const signes = /['’]|\p{M}/u.test(it.t.normalize('NFD'))
    assert.equal(corrige(it, d, lex[k]).points, signes ? .5 : 1, it.t); assert.equal(corrige(it, it.t.toLowerCase().replace(/[¿?¡!.,]/g, ''), lex[k]).points, 1, it.t); assert.ok(corrige(it, it.t, lex[k]).mots.every(m => m.etat === 'juste'), it.t)
  }
})
test('un accent oublié est juste, et montré', () => { const r = juge('espagnol', '¿Cómo estás?', 'como estas'); assert.equal(r.points, .5); assert.equal(etats(r), 'accent accent') })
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
test('mots collés ou coupés : un demi-point, et on montre lesquels', () => {
  const r = juge('lingala', 'Matondo mingi', 'Matondomingi'); assert.equal(r.points, .5); assert.equal(r.espaces, 'colles'); assert.equal(etats(r), 'espace espace')
  assert.equal(etats(juge('lingala', 'Pesa ngai mayi', 'pesangai mayi')), 'espace espace juste')
  const c = juge('espagnol', 'Tengo hambre', 'ten go hambre'); assert.equal(c.points, .5); assert.equal(c.espaces, 'coupes'); assert.equal(etats(c), 'espace juste')
  assert.equal(juge('espagnol', '¿Cómo estás?', 'comoestas').points, .5)
  assert.equal(juge('lingala', 'Matondo mingi', 'matondominge').points, 0) // collé et faux
  assert.equal(juge('espagnol', 'Estoy en casa', 'enestoy casa').points, 0)
})
test('la forme longue vaut le point entier, sans apostrophe un demi', () => { assert.equal(juge('anglais', "I'm tired", 'I am tired').points, 1); assert.equal(juge('anglais', "I'm tired", 'I’m tired').points, 1); assert.equal(juge('anglais', "I'm tired", 'im tired').points, .5) })
test('un nombre : les chiffres valent le mot, le point entier', () => {
  assert.equal(nombreFr('Dix'), 10); assert.equal(nombreFr('vingt et un'), 21); assert.equal(nombreFr('Quatre-vingt-dix'), 90); assert.equal(nombreFr('Bonjour'), null)
  assert.equal(juge('espagnol', 'Dos', '2').points, 1); assert.equal(juge('lingala', 'Zomi', '10').points, 1); assert.equal(juge('anglais', 'Six', ' 6 ').points, 1)
  assert.equal(juge('espagnol', 'Dos', '3').ok, false)
  assert.equal(juge('espagnol', 'Tengo dos hermanos', 'tengo 2 hermanos').ok, false) // seul un mot seul se chiffre
})
