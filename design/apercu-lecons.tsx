// Page de relecture des leçons (design/apercu-lecons.html) : tout ce que l'app montrera d'une leçon,
// numéroté pour pouvoir dire « leçon 3, phrase 5 », avec une écoute par voix.
import { createRoot } from 'react-dom/client'
import '@fontsource/young-serif/400.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '../src/styles/global.css'
import { COURSES } from '../js/lessons.js'
import { canTile } from '../js/course.js'
import { VOICES, phraseUrl, wordUrl } from '../js/voice.js'
import { Scene, type SceneData } from '../src/components/Scene'

// La page défile à l'intérieur de #root : html et body restent figés (format téléphone de l'app, global.css)
Object.assign(document.getElementById('root')!.style, { overflowY: 'auto', overscrollBehavior: 'contain' })

type Item = { t: string; tr: string }
type Lesson = {
  id: string; title: string; explain: string; verified: boolean; chapter?: number; breakdown: [string, string][]
  items: Item[]; drills: { q: string; a: string; wrong: string[] }[]; scene?: SceneData & { verified: boolean }
}
type Course = 'lingala' | 'espagnol' | 'anglais'
const NOMS: Record<Course, string> = { lingala: 'Lingala', espagnol: 'Espagnol', anglais: 'Anglais' }

const query = new URLSearchParams(location.search)
const asked = query.get('langue') as Course
const course: Course = asked in NOMS ? asked : 'lingala'
const all = query.has('tout')
const lessons = (COURSES[course].lessons as unknown as Lesson[]).filter(l => all || !l.verified)
// Le rang dans le chapitre (relues comprises) : le même numéro d'une relecture à l'autre
const numberOf = (l: Lesson) => (COURSES[course].lessons as unknown as Lesson[]).filter(o => (o.chapter ?? 1) === (l.chapter ?? 1)).indexOf(l) + 1
const cast = (COURSES[course] as { cast: Record<string, string> }).cast
const voices = VOICES[course] as { id: string; name: string }[]
const labels = { badge: 'Scène', next: 'Suivant', showText: 'Afficher le texte', hideText: 'Masquer le texte' }

let playing: HTMLAudioElement | null = null
function play(it: Item, voice: string) {
  playing?.pause()
  playing = new Audio(canTile(it) ? phraseUrl(course, it.t, voice) : wordUrl(course, it.t, voice))
  void playing.play()
}

const btn = { font: 'inherit', fontWeight: 800, fontSize: '.85rem', padding: '5px 10px', borderRadius: 99, border: 'var(--border)', background: 'var(--card)', color: 'var(--ink)', cursor: 'pointer' }
const soft = { color: 'var(--ink-soft)' }

function Page() {
  return (
    <main style={{ maxWidth: 520, margin: '0 auto', padding: '24px 16px 80px', display: 'grid', gap: 44 }}>
      <header style={{ display: 'grid', gap: 8 }}>
        <h1 style={{ color: 'var(--forest)', fontSize: '1.9rem' }}>Les leçons à relire</h1>
        <p style={soft}>
          {lessons.length ? `${NOMS[course]} : ${lessons.length} leçons. Écoute avec les deux voix et note le numéro de ce qui cloche.` : 'Rien à relire.'}
        </p>
        <p>{(Object.keys(NOMS) as Course[]).filter(c => c !== course).map(c => <a key={c} style={{ marginRight: 16 }} href={`design/apercu-lecons.html?tout=1&langue=${c}`}>{NOMS[c]}</a>)}</p>
      </header>
      {lessons.map(l => (
        <section key={l.id} style={{ display: 'grid', gap: 14 }}>
          <h2 style={{ fontSize: '1.4rem' }}>
            {numberOf(l)}. {l.title} <small style={{ color: l.verified ? 'var(--forest)' : 'var(--tomato)' }}>{l.verified ? '· relue' : '· à relire'}</small>
          </h2>
          <p>{l.explain}</p>
          <p style={soft}>Mot à mot : {l.breakdown.map(([w, g]) => `${w} = ${g}`).join(' · ')}</p>
          <ol style={{ margin: 0, paddingLeft: 28, display: 'grid', gap: 10 }}>
            {l.items.map(it => (
              <li key={it.t}>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ flex: 1, minWidth: 180 }}><b>{it.t}</b><br /><span style={soft}>{it.tr}</span></span>
                  {voices.map(v => <button key={v.id} type="button" style={btn} onClick={() => play(it, v.id)}>{v.name}</button>)}
                </span>
              </li>
            ))}
          </ol>
          <h3>Questions à choix</h3>
          <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>
            {l.drills.map(d => <li key={d.q}>{d.q} → <b>{d.a}</b><br /><span style={soft}>Mauvais choix : {d.wrong.join(' · ')}</span></li>)}
          </ul>
          {l.scene && <Scene scene={l.scene} course={course} cast={cast} muted={false} look="voice" labels={labels} textOpen onNext={() => {}} />}
        </section>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Page />)
