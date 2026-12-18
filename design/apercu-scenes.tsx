// Page de relecture des scènes (design/apercu-scenes.html) : chaque scène de lingala, relue ou non,
// telle que l'app l'affiche, avec la leçon dont elle vient et son état de relecture.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/young-serif/400.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '../src/styles/global.css'
import { COURSES } from '../js/lessons.js'
import { visibleLessons } from '../js/course.js'
import { Scene, type SceneData, type SceneLook } from '../src/components/Scene'

// La page défile à l'intérieur de #root : html et body restent figés (format téléphone de l'app, global.css)
Object.assign(document.getElementById('root')!.style, { overflowY: 'auto', overscrollBehavior: 'contain' })

type Lesson = { id: string; title: string; scene?: SceneData & { verified: boolean } }
const lessons = (visibleLessons(COURSES.lingala) as Lesson[]).filter(l => l.scene)
const labels = { badge: 'Scène', listen: 'Écouter', stop: 'Arrêter', next: 'Suivant' }

function Page() {
  const [look, setLook] = useState<SceneLook>('voice')
  const pill = (v: SceneLook, text: string) => (
    <button type="button" onClick={() => setLook(v)} style={{
      font: 'inherit', fontWeight: 800, padding: '6px 14px', borderRadius: 99, border: 'var(--border)', cursor: 'pointer',
      background: look === v ? 'var(--forest)' : 'var(--card)', color: look === v ? 'var(--on-accent)' : 'var(--ink)',
    }}>{text}</button>
  )
  return (
    <main style={{ maxWidth: 430, margin: '0 auto', padding: '24px 16px 80px', display: 'grid', gap: 34 }}>
      <header style={{ display: 'grid', gap: 10 }}>
        <h1 style={{ color: 'var(--forest)', fontSize: '1.9rem' }}>Les scènes à relire</h1>
        <p style={{ color: 'var(--ink-soft)', fontWeight: 700 }}>
          Une scène par leçon de lingala, après les cartes « Nouveau ». Une scène n'apparaît dans l'app
          qu'une fois relue (verified: true dans js/lessons.js). Toucher une bulle la fait entendre seule.
        </p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <b style={{ color: 'var(--ink-soft)' }}>Présentation :</b> {pill('voice', 'Vocal')} {pill('text', 'Texte')}
        </div>
      </header>
      {lessons.map((l, i) => (
        <section key={l.id} style={{ display: 'grid', gap: 22 }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--ink)' }}>
            {i + 1}. {l.title}{' '}
            <small style={{ color: l.scene!.verified ? 'var(--forest)' : 'var(--tomato)', fontFamily: 'var(--font-body)', fontWeight: 800 }}>
              {l.scene!.verified ? '· relue' : '· à relire'}
            </small>
          </h2>
          <Scene scene={l.scene!} course="lingala" muted={false} look={look} labels={labels} onNext={() => {}} />
        </section>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Page />)
