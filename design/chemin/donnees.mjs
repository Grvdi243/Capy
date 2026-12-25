// Les vraies leçons d'espagnol, pour la démo : node donnees.mjs → donnees.js
import { writeFileSync } from 'node:fs'
import { COURSES } from '../../js/lessons.js'
import { chapterOf, visibleLessons } from '../../js/course.js'
const lecons = visibleLessons(COURSES.espagnol).map(l => ({ titre: l.title, chapitre: chapterOf(l), phrases: l.items.slice(0, 3).map(i => [i.t, i.tr]) }))
writeFileSync(new URL('donnees.js', import.meta.url), `// Fait par donnees.mjs, d'après js/lessons.js\nexport const LECONS = ${JSON.stringify(lecons, null, 1)}\n`)
