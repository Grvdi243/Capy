// La voix d'une phrase de la langue apprise, si elle a un fichier (phrase à étiquettes, ou un seul mot)
import { canTile, hasVoice as voiced } from '../../js/course.js'
import { sayPhrase, sayWord } from '../../js/voice.js'
import type { TileItem } from '../components/Tiles'

export const hasVoice = voiced as (it: TileItem) => boolean
// force : hors quiz, même si la voix y a été coupée ; lent : ralentie sans devenir grave (js/voice.js)
export function speak(learning: string, it: TileItem, options?: { force?: boolean; lent?: boolean }) {
  if (canTile(it)) sayPhrase(learning, it.t, options)
  else if (hasVoice(it)) sayWord(learning, it.t, options)
}
