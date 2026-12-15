// ============================================================
//  Textes (français / espagnol). La langue suit le profil :
//  qui apprend le lingala parle espagnol, et inversement.
//  Les icônes sont dans l'interface (SVG) : pas d'emoji-icône dans les libellés.
// ============================================================
import { PASS_SCORE } from '../../js/course.js'
import { FEED_PER_WORD, COINS_PER_WORD } from './supabase'
import type { Species } from './types'

export type Lang = 'fr' | 'es'

const fr = {
  signup: 'Créer mon compte', login: 'Se connecter', haveAccount: "J'ai déjà un compte", noAccount: 'Créer un compte',
  name: 'Ton prénom', email: 'Email', password: 'Mot de passe (6 caractères min.)',
  learnQ: 'Tu veux apprendre…', lingala: 'Le lingala', espagnol: "L'espagnol",
  checkMail: 'Vérifie ta boîte mail pour confirmer ton compte, puis connecte-toi.',
  welcome: 'Apprenez à deux, en prenant soin de vos animaux.',
  profileTitle: 'Encore une étape',
  pairTitle: 'Relie-toi à ton/ta partenaire',
  pairHelp: "L'un de vous crée un code, l'autre le saisit.",
  createCode: 'Créer un code', joinCode: "J'ai un code", join: 'Rejoindre', codePh: 'CODE',
  yourCode: 'Ton code (valable 15 min)', waitingPartner: 'En attente de ton/ta partenaire…', newCode: 'Nouveau code',
  or: 'ou',
  chooseTitle: (p: string) => `Choisis l'animal dont ${p} va prendre soin`,
  chooseHelp: 'Ce choix est définitif.',
  give: (p: string, s: Species) => `Offrir ${({ capybara: 'un capybara', chat: 'un chat', chien: 'un chien' })[s]} à ${p}`,
  waitingPet: (p: string) => `${p} est en train de choisir ton animal…`,
  myPet: (s: Species) => ({ capybara: 'Ton capybara', chat: 'Ton chat', chien: 'Ton chien' })[s],
  theirPet: (s: Species, p: string) => `${({ capybara: 'Le capybara', chat: 'Le chat', chien: 'Le chien' })[s]} de ${p}`,
  status: { sick: 'est malade', starving: 'meurt de faim', hungry: 'a faim', lonely: 'se sent délaissé', happy: 'est aux anges', ok: 'va bien' },
  belly: 'Ventre', love: 'Amour',
  level: (n: number) => `Niveau ${n}`,
  petHint: 'Caresse-le du doigt',
  feedTitle: 'Le nourrir en apprenant',
  lessonOf: (i: number, n: number) => `Leçon ${i} / ${n}`,
  noLessons: 'Leçons en préparation…',
  start: "C'est parti !", check: 'Vérifier', build: 'Construis la phrase :', transform: 'Transforme',
  passed: (next?: string) => (next ? `Leçon réussie ! Prochaine : ${next}` : 'Leçon réussie !'),
  retry: `Encore un essai : ${PASS_SCORE}/10 pour passer à la suite`,
  question: (i: number, n: number) => `Question ${i} / ${n}`,
  whatMeans: 'Que veut dire…', howSay: 'Comment on dit…',
  streak: (n: number) => `Série de ${n} !`,
  correct: (g: number, n: number) => `${g}/${n} bonnes réponses`,
  fed: (n: number) => (n > 0 ? `+${n * FEED_PER_WORD} ventre · +${n * COINS_PER_WORD} pièces` : 'Rien à manger cette fois…'),
  back: 'Retour',
  evt: { feed: 'a appris et nourri son animal', pet: 'a fait un câlin à son animal', choose: 'a offert un animal', join: "a rejoint l'aventure" },
  ago: (m: number) => (m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.floor(m / 60)} h` : `il y a ${Math.floor(m / 1440)} j`),
  activity: 'Activité',
  coins: 'pièces',
  quit: 'Quitter', listen: 'Écouter la phrase', mute: 'Couper la voix', unmute: 'Remettre la voix',
  good: 'Bien joué !', answerWas: 'La réponse :', lessonLabel: 'Leçon du jour', breakdown: 'Mot à mot',
  levelShort: (n: number) => `Niv. ${n}`,
  timeLeft: (n: number) => `${n} s`,
  duelVs: 'contre',
  logout: 'Se déconnecter', error: 'Oups : ',
  duelTitle: 'Duel',
  duelChoose: (p: string) => `Défie ${p} : 60 s de phrases, le gagnant prend le pot. Ta mise :`,
  duelOffline: (p: string) => `${p} n'est pas dans l'app en ce moment.`,
  duelNoCoins: 'Il vous faut au moins 10 pièces chacun pour un duel.',
  duelInvite: (p: string, n: number) => `${p} te défie ! Mise : ${n} pièces`,
  duelWaiting: (p: string) => `En attente de la réponse de ${p}…`,
  accept: 'Accepter', decline: 'Refuser', cancel: 'Annuler',
  duelCancelled: 'Duel annulé.',
  duelFinishing: 'Le juge compte les points…',
  duelLater: "Résultat bientôt : reviens sur l'accueil.",
  duelResult: { win: 'Victoire !', lose: 'Perdu… la revanche ?', draw: 'Égalité' },
}

export type Texts = typeof fr

const es: Texts = {
  signup: 'Crear mi cuenta', login: 'Entrar', haveAccount: 'Ya tengo cuenta', noAccount: 'Crear una cuenta',
  name: 'Tu nombre', email: 'Email', password: 'Contraseña (mín. 6 caracteres)',
  learnQ: 'Quieres aprender…', lingala: 'Lingala', espagnol: 'Español',
  checkMail: 'Revisa tu correo para confirmar tu cuenta y luego entra.',
  welcome: 'Aprended juntos, cuidando de vuestros animales.',
  profileTitle: 'Un paso más',
  pairTitle: 'Conéctate con tu pareja',
  pairHelp: 'Uno crea un código, el otro lo escribe.',
  createCode: 'Crear un código', joinCode: 'Tengo un código', join: 'Unirme', codePh: 'CÓDIGO',
  yourCode: 'Tu código (válido 15 min)', waitingPartner: 'Esperando a tu pareja…', newCode: 'Nuevo código',
  or: 'o',
  chooseTitle: p => `Elige el animal que ${p} va a cuidar`,
  chooseHelp: 'Esta elección es definitiva.',
  give: (p, s) => `Regalar ${({ capybara: 'un capibara', chat: 'un gato', chien: 'un perro' })[s]} a ${p}`,
  waitingPet: p => `${p} está eligiendo tu animal…`,
  myPet: s => ({ capybara: 'Tu capibara', chat: 'Tu gato', chien: 'Tu perro' })[s],
  theirPet: (s, p) => `${({ capybara: 'El capibara', chat: 'El gato', chien: 'El perro' })[s]} de ${p}`,
  status: { sick: 'está enfermo', starving: 'se muere de hambre', hungry: 'tiene hambre', lonely: 'se siente abandonado', happy: 'está feliz', ok: 'está bien' },
  belly: 'Barriga', love: 'Amor',
  level: n => `Nivel ${n}`,
  petHint: 'Acarícialo con el dedo',
  feedTitle: 'Aliméntalo aprendiendo',
  lessonOf: (i, n) => `Lección ${i} / ${n}`,
  noLessons: 'Lecciones en preparación…',
  start: '¡Vamos!', check: 'Comprobar', build: 'Construye la frase:', transform: 'Transforma',
  passed: next => (next ? `¡Lección superada! Siguiente: ${next}` : '¡Lección superada!'),
  retry: `Otro intento: ${PASS_SCORE}/10 para pasar a la siguiente`,
  question: (i, n) => `Pregunta ${i} / ${n}`,
  whatMeans: '¿Qué significa…?', howSay: '¿Cómo se dice…?',
  streak: n => `¡Racha de ${n}!`,
  correct: (g, n) => `${g}/${n} correctas`,
  fed: n => (n > 0 ? `+${n * FEED_PER_WORD} barriga · +${n * COINS_PER_WORD} monedas` : 'Nada que comer esta vez…'),
  back: 'Volver',
  evt: { feed: 'aprendió y alimentó a su animal', pet: 'abrazó a su animal', choose: 'regaló un animal', join: 'se unió a la aventura' },
  ago: m => (m < 1 ? 'ahora mismo' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h` : `hace ${Math.floor(m / 1440)} d`),
  activity: 'Actividad',
  coins: 'monedas',
  quit: 'Salir', listen: 'Escuchar la frase', mute: 'Silenciar la voz', unmute: 'Activar la voz',
  good: '¡Muy bien!', answerWas: 'La respuesta:', lessonLabel: 'Lección del día', breakdown: 'Palabra por palabra',
  levelShort: n => `Niv. ${n}`,
  timeLeft: n => `${n} s`,
  duelVs: 'contra',
  logout: 'Cerrar sesión', error: 'Ups: ',
  duelTitle: 'Duelo',
  duelChoose: p => `Reta a ${p}: 60 s de frases, el ganador se lleva el bote. Tu apuesta:`,
  duelOffline: p => `${p} no está en la app ahora mismo.`,
  duelNoCoins: 'Necesitáis al menos 10 monedas cada uno para un duelo.',
  duelInvite: (p, n) => `¡${p} te reta! Apuesta: ${n} monedas`,
  duelWaiting: p => `Esperando la respuesta de ${p}…`,
  accept: 'Aceptar', decline: 'Rechazar', cancel: 'Cancelar',
  duelCancelled: 'Duelo cancelado.',
  duelFinishing: 'El juez cuenta los puntos…',
  duelLater: 'Resultado pronto: vuelve al inicio.',
  duelResult: { win: '¡Victoria!', lose: 'Perdiste… ¿revancha?', draw: 'Empate' },
}

export const TEXTS: Record<Lang, Texts> = { fr, es }

export function initialLang(): Lang {
  const saved = localStorage.getItem('lang')
  if (saved === 'fr' || saved === 'es') return saved
  return navigator.language?.startsWith('es') ? 'es' : 'fr'
}
