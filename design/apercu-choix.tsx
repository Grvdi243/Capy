// ESSAI jetable : la vitrine (src/screens/Choose.tsx) sans compte. Rien n'est envoyé : adopter et nommer sont simulés.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/young-serif/400.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '../src/styles/global.css'
import { AppProvider } from '../src/app/context'
import { Button, Screen, Spacer } from '../src/components/ui'
import { Choose } from '../src/screens/Choose'
import { initSfx } from '../js/sfx.js'

initSfx()
function Page() {
  const [round, setRound] = useState(0)
  const [end, setEnd] = useState<string | null>(null)
  if (end !== null) return (
    <Screen>
      <Spacer />
      <h1 style={{ color: 'var(--forest)', textAlign: 'center' }}>{end ? `${end} t'attend chez toi !` : "Ton compagnon t'attend !"}</h1>
      <p style={{ textAlign: 'center', fontWeight: 600 }}>Fin de l'essai. Dans l'app, on arrive ici sur l'accueil.</p>
      <Button onClick={() => { setEnd(null); setRound(r => r + 1) }}>Recommencer</Button>
      <Spacer />
    </Screen>
  )
  return <Choose key={round} onAdopt={async () => {}} onName={async n => setEnd(n ?? '')} />
}
createRoot(document.getElementById('root')!).render(<AppProvider><Page /></AppProvider>)
