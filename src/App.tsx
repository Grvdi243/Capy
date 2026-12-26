// Aiguillage : l'écran se déduit de l'état serveur, une « vue » peut passer par-dessus l'accueil
import { useCallback, useEffect, useState } from 'react'
import { arrivee } from './lib/arrivee'
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react'
import { AppProvider, useApp, type View } from './app/context'
import { useRetour } from './lib/retour'
import { adieu } from './lib/compte'
import { VUE } from '../js/retour.js'
import { precedente } from '../js/nav.js'
import { Brand, Toast } from './components/ui'
import { Splash } from './components/Splash'
import { imagePrete } from './components/Welcome'
import { AuthScreen } from './screens/Auth'
import { InviteScreen, ProfileScreen } from './screens/Setup'
import { ChooseScreen } from './screens/Choose'
import { ConversationScreen } from './screens/Conversation'
import { HomeScreen, SpyScreen } from './screens/Home'
import { GamesScreen } from './screens/Games'
import { SavoirScreen } from './screens/Savoir'
import { ShopScreen } from './screens/Shop'
import { LessonScreen } from './screens/Lesson'
import { SeanceScreen } from './screens/Seance'
import { BombScreen, DuelScreen } from './screens/Duel'

function Screens() {
  const { t, toast, screen, view, setView, navDir, toastMsg, state } = useApp()
  const [entered, setEntered] = useState(false) // l'ouverture est finie : les écrans peuvent se monter
  // L'arrivée : le mot posé, l'accueil se charge sous l'ouverture ; le papier ne s'efface qu'une fois la pièce 3D prête
  // (8 s au plus), et la caméra plonge alors du ciel (src/lib/arrivee.ts)
  const [written, setWritten] = useState(false)
  const [piece, setPiece] = useState(arrivee.piecePrete)
  useEffect(() => arrivee.onPrete(() => setPiece(true)), [])
  useEffect(() => {
    if (!written || screen !== 'home' || piece) return
    const id = setTimeout(() => setPiece(true), 8000)
    return () => clearTimeout(id)
  }, [written, screen, piece])
  // Pas connecté : l'écran de connexion se monte sous l'ouverture, qui attend son image avant de s'effacer
  const dehors = screen === 'auth' || screen === 'reset'
  const [image, setImage] = useState(false)
  useEffect(() => { if (dehors && !entered) imagePrete().then(() => setImage(true)) }, [dehors, entered])
  const onWritten = useCallback(() => setWritten(true), [])
  const enter = useCallback(() => { setEntered(true); arrivee.entre(); if (adieu()) toast(t.deleted) }, [t, toast]) // le compte vient d'être supprimé
  const sens = useReducedMotion() ? 0 : navDir
  const home = (entered || written) && screen === 'home'
  const ready = screen !== 'loading' && (screen !== 'home' || piece || entered) && (!dehors || image || entered)
  const depuisTuile = home && view?.kind === 'lesson' && view.depart
  const linked = Boolean(state?.partner_pet)
  // Retour (Android) : l'écran d'avant. En duel, c'est l'écran de jeu qui répond (il demande d'abord)
  useRetour(home && view !== null && view.kind !== 'duel', () => setView(precedente(view) as View | null), VUE)
  return (
    <>
      <AnimatePresence mode={depuisTuile ? 'sync' : 'wait'} custom={depuisTuile ? 'tuile' : sens}>
        {entered && screen === 'loading' && (
          <motion.div key="loading" className="loading" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: .3 } }} exit={{ opacity: 0 }}>
            <Brand />
          </motion.div>
        )}
        {screen === 'auth' && <AuthScreen key="auth" deja={!entered} />}
        {screen === 'reset' && <AuthScreen key="reset" recovery deja={!entered} />}
        {entered && screen === 'conversation' && <ConversationScreen key="conversation" />}
        {entered && screen === 'profile' && <ProfileScreen key="profile" />}
        {entered && screen === 'choose' && <ChooseScreen key="choose" />}
        {home && (!view || view.kind === 'amenager') && <HomeScreen key="home" />}
        {home && view?.kind === 'lesson' && <LessonScreen key="lesson" depart={view.depart} />}
        {home && (view?.kind === 'quiz' || view?.kind === 'end') && <SeanceScreen key="seance" view={view} />}
        {home && linked && view?.kind === 'games' && <GamesScreen key="games" />}
        {home && linked && view?.kind === 'spy' && <SpyScreen key="spy" />}
        {home && view?.kind === 'savoir' && <SavoirScreen key={`savoir${view.lesson ?? ''}`} lesson={view.lesson} chapitre={view.chapitre} top={view.top} />}
        {home && view?.kind === 'invite' && <InviteScreen key="invite" />}
        {home && view?.kind === 'shop' && <ShopScreen key="shop" start={view.tab} />}
        {home && linked && view?.kind === 'duel' && (view.duel.game === 'bomb'
          ? <BombScreen key={`duel-${view.duel.id}`} duel={view.duel} />
          : <DuelScreen key={`duel-${view.duel.id}`} duel={view.duel} />)}
      </AnimatePresence>
      <AnimatePresence>{toastMsg && <Toast key="toast" message={toastMsg} />}</AnimatePresence>
      <Splash ready={ready} nuages={screen === 'home'} onDone={enter} onWritten={onWritten} />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      {/* « Réduire les animations » du téléphone : plus rien ne se déplace, les fondus restent */}
      <MotionConfig reducedMotion="user"><Screens /></MotionConfig>
    </AppProvider>
  )
}
