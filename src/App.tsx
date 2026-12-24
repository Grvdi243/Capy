// Aiguillage : l'écran se déduit de l'état serveur, une « vue » peut passer par-dessus l'accueil
import { useCallback, useState } from 'react'
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react'
import { AppProvider, useApp, type View } from './app/context'
import { useRetour } from './lib/retour'
import { adieu } from './lib/compte'
import { VUE } from '../js/retour.js'
import { precedente } from '../js/nav.js'
import { Brand, Toast } from './components/ui'
import { Splash } from './components/Splash'
import { AuthScreen } from './screens/Auth'
import { InviteScreen, ProfileScreen } from './screens/Setup'
import { ChooseScreen } from './screens/Choose'
import { HomeScreen, SpyScreen } from './screens/Home'
import { GamesScreen } from './screens/Games'
import { SavoirScreen } from './screens/Savoir'
import { ShopScreen } from './screens/Shop'
import { EndScreen, LessonScreen, QuizScreen } from './screens/Lesson'
import { BombScreen, DuelScreen } from './screens/Duel'

function Screens() {
  const { t, toast, screen, view, setView, navDir, toastMsg, state } = useApp()
  const [entered, setEntered] = useState(false) // l'ouverture est finie : les écrans peuvent se monter
  const enter = useCallback(() => { setEntered(true); if (adieu()) toast(t.deleted) }, [t, toast]) // le compte vient d'être supprimé
  const sens = useReducedMotion() ? 0 : navDir
  const home = entered && screen === 'home'
  const linked = Boolean(state?.partner_pet)
  // Retour (Android) : l'écran d'avant. En duel, c'est l'écran de jeu qui répond (il demande d'abord)
  useRetour(home && view !== null && view.kind !== 'duel', () => setView(precedente(view) as View | null), VUE)
  return (
    <>
      <AnimatePresence mode="wait" custom={sens}>
        {entered && screen === 'loading' && (
          <motion.div key="loading" className="loading" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: .3 } }} exit={{ opacity: 0 }}>
            <Brand />
          </motion.div>
        )}
        {entered && screen === 'auth' && <AuthScreen key="auth" />}
        {entered && screen === 'reset' && <AuthScreen key="reset" recovery />}
        {entered && screen === 'profile' && <ProfileScreen key="profile" />}
        {entered && screen === 'choose' && <ChooseScreen key="choose" />}
        {home && (!view || view.kind === 'amenager') && <HomeScreen key="home" />}
        {home && view?.kind === 'lesson' && <LessonScreen key="lesson" />}
        {home && view?.kind === 'quiz' && <QuizScreen key={view.review ? `review${view.reviewOf ?? ''}` : 'quiz'} review={view.review} reviewOf={view.reviewOf} erreurs={view.erreurs} notee={view.notee} />}
        {home && view?.kind === 'end' && <EndScreen key="end" good={view.good} total={view.total} lessonId={view.lessonId} review={view.review} coins={view.coins} speech={view.speech} settled={view.settled} hors={view.hors} erreurs={view.erreurs} notee={view.notee} refait={view.refait} />}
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
      <Splash ready={screen !== 'loading'} onDone={enter} />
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
