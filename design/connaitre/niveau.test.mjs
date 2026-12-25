import test from 'node:test'
import assert from 'node:assert/strict'
import { commence, suivant } from './niveau.js'
const L = [1, 2, 5, 6, 9, 16, 18, 21, 24]
function joue(sait, depart) { const rep = []; for (let i; (i = suivant(rep, depart, L.length)) != null;) { assert.ok(!rep.some(r => r.i === i), 'jamais deux fois le même'); rep.push({ i, ok: sait(i) }) } return [commence(rep, L, 25), rep.length] }
test('ne sait rien : deux exercices, première leçon', () => assert.deepEqual(joue(() => false, 0), [1, 2]))
test('sait tout : la dernière leçon', () => assert.deepEqual(joue(() => true, 0), [25, 9]))
test('sait les quatre premiers', () => assert.deepEqual(joue(i => i < 4, 0), [7, 6]))
test('une seule erreur ne l’arrête pas', () => assert.deepEqual(joue(i => i < 6 && i !== 2, 0), [17, 8]))
test('s’est surestimé : on redescend jusqu’à ce qu’il sait', () => assert.deepEqual(joue(i => i < 2, 3), [3, 4]))
test('s’est surestimé et ne sait rien', () => assert.deepEqual(joue(() => false, 3), [1, 5]))
test('parti du haut, jamais bloqué', () => { for (let d = 0; d < 9; d++) for (let m = 0; m < 512; m++) { const [l, n] = joue(i => m >> i & 1, d); assert.ok(l >= 1 && l <= 25 && n <= 9) } })
