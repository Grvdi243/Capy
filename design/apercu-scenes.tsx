// Page de relecture des scènes (design/apercu-scenes.html) : chaque scène (lingala, espagnol ou anglais), relue ou non,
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
type Course = 'lingala' | 'espagnol' | 'anglais'
const scenesOf = (course: Course) => (visibleLessons(COURSES[course]) as Lesson[]).filter(l => l.scene)
const labels = { badge: 'Scène', next: 'Suivant', showText: 'Afficher le texte', hideText: 'Masquer le texte' }

function Page() {
  const [look, setLook] = useState<SceneLook>('voice')
  const [textOpen, setTextOpen] = useState(true) // relecture : le texte affiché d'emblée
  const [course, setCourse] = useState<Course>(() => { const l = new URLSearchParams(location.search).get('langue') as Course; return l in COURSES ? l : 'lingala' })
  const lessons = scenesOf(course)
  const tab = (v: Course, text: string) => (
    <button type="button" onClick={() => setCourse(v)} style={{
      font: 'inherit', fontWeight: 800, padding: '6px 14px', borderRadius: 99, border: 'var(--border)', cursor: 'pointer',
      background: course === v ? 'var(--forest)' : 'var(--card)', color: course === v ? 'var(--on-accent)' : 'var(--ink)',
    }}>{text}</button>
  )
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
          Une scène par leçon, après les cartes « Nouveau » : Mbayo et Abi en lingala, Matilda et Esaú en espagnol, Abigail et Tyler en anglais. Une scène n'apparaît dans l'app
          qu'une fois relue (verified: true dans js/lessons.js). Chaque message se joue avec son bouton lecture.
        </p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <b style={{ color: 'var(--ink-soft)' }}>Langue :</b> {tab('lingala', 'Lingala')} {tab('espagnol', 'Espagnol')} {tab('anglais', 'Anglais')}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <b style={{ color: 'var(--ink-soft)' }}>Texte des vocaux :</b>
          <button type="button" onClick={() => setTextOpen(v => !v)} style={{
            font: 'inherit', fontWeight: 800, padding: '6px 14px', borderRadius: 99, border: 'var(--border)', cursor: 'pointer',
            background: textOpen ? 'var(--forest)' : 'var(--card)', color: textOpen ? 'var(--on-accent)' : 'var(--ink)',
          }}>{textOpen ? 'Affiché' : 'Caché (comme dans l\'app)'}</button>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <b style={{ color: 'var(--ink-soft)' }}>Présentation :</b> {pill('voice', 'Vocal')} {pill('text', 'Texte')}
        </div>
      </header>
      {lessons.map((l, i) => (
        <section key={course + l.id + textOpen} style={{ display: 'grid', gap: 22 }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--ink)' }}>
            {i + 1}. {l.title}{' '}
            <small style={{ color: l.scene!.verified ? 'var(--forest)' : 'var(--tomato)', fontFamily: 'var(--font-body)', fontWeight: 800 }}>
              {l.scene!.verified ? '· relue' : '· à relire'}
            </small>
          </h2>
          <Scene scene={l.scene!} course={course} cast={(COURSES[course] as { cast?: Record<string, string> }).cast} muted={false} look={look} labels={labels} textOpen={textOpen} onNext={() => {}} />
        </section>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Page />)
