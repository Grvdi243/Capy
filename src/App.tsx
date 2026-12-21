// Aiguillage : l'écran se déduit de l'état serveur, une « vue » peut passer par-dessus l'accueil
import { AnimatePresence } from 'motion/react'
import { AppProvider, useApp } from './app/context'
import { Brand, Toast } from './components/ui'
import { motion } from 'motion/react'
import { Splash } from './components/Splash'
import { AuthScreen } from './screens/Auth'
import { ChooseScreen, InviteScreen, ProfileScreen } from './screens/Setup'
import { HomeScreen, PetScreen, SpyScreen } from './screens/Home'
import { GamesScreen } from './screens/Games'
import { ShopScreen } from './screens/Shop'
import { EndScreen, LessonScreen, QuizScreen } from './screens/Lesson'
import { DuelScreen } from './screens/Duel'

function Screens() {
  const { screen, view, toastMsg, state } = useApp()
  const home = screen === 'home'
  const linked = Boolean(state?.partner_pet)
  return (
    <>
      <AnimatePresence mode="wait">
        {screen === 'loading' && (
          <motion.div key="loading" className="loading" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: .3 } }} exit={{ opacity: 0 }}>
            <Brand />
          </motion.div>
        )}
        {screen === 'auth' && <AuthScreen key="auth" />}
        {screen === 'reset' && <AuthScreen key="reset" recovery />}
        {screen === 'profile' && <ProfileScreen key="profile" />}
        {screen === 'choose' && <ChooseScreen key="choose" />}
        {home && !view && <HomeScreen key="home" />}
        {home && view?.kind === 'lesson' && <LessonScreen key="lesson" />}
        {home && view?.kind === 'quiz' && <QuizScreen key={view.review ? `review${view.reviewOf ?? ''}` : 'quiz'} review={view.review} reviewOf={view.reviewOf} />}
        {home && view?.kind === 'end' && <EndScreen key="end" good={view.good} total={view.total} lessonId={view.lessonId} review={view.review} coins={view.coins} speech={view.speech} />}
        {home && linked && view?.kind === 'games' && <GamesScreen key="games" />}
        {home && linked && view?.kind === 'spy' && <SpyScreen key="spy" />}
        {home && view?.kind === 'pet' && <PetScreen key="pet" />}
        {home && view?.kind === 'invite' && <InviteScreen key="invite" />}
        {home && view?.kind === 'shop' && <ShopScreen key="shop" />}
        {home && linked && view?.kind === 'duel' && <DuelScreen key={`duel-${view.duel.id}`} duel={view.duel} />}
      </AnimatePresence>
      <AnimatePresence>{toastMsg && <Toast key="toast" message={toastMsg} />}</AnimatePresence>
      <Splash ready={screen !== 'loading'} />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Screens />
    </AppProvider>
  )
}
