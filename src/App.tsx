// Aiguillage : l'écran se déduit de l'état serveur (voir app/context.tsx)
import { AnimatePresence } from 'motion/react'
import { AppProvider, useApp } from './app/context'
import { Toast } from './components/ui'
import { AuthScreen } from './screens/Auth'
import { ChooseScreen, PairScreen, ProfileScreen, WaitingScreen } from './screens/Setup'
import { HomeScreen } from './screens/Home'

function Screens() {
  const { screen, toastMsg, toast } = useApp()
  return (
    <>
      <AnimatePresence mode="wait">
        {screen === 'auth' && <AuthScreen key="auth" />}
        {screen === 'profile' && <ProfileScreen key="profile" />}
        {screen === 'pair' && <PairScreen key="pair" />}
        {screen === 'choose' && <ChooseScreen key="choose" />}
        {screen === 'waiting' && <WaitingScreen key="waiting" />}
        {screen === 'home' && <HomeScreen key="home" onOpenLesson={() => toast('Leçons : étape 3 de la migration')} />}
      </AnimatePresence>
      <AnimatePresence>{toastMsg && <Toast key="toast" message={toastMsg} />}</AnimatePresence>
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
