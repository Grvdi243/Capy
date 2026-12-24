// La voix d'une phrase de la langue apprise, si elle a un fichier (phrase à étiquettes, ou un seul mot)
import { canTile, tileWords } from '../../js/course.js'
import { sayPhrase, sayWord } from '../../js/voice.js'
import type { TileItem } from '../components/Tiles'

export const hasVoice = (it: TileItem) => canTile(it) || tileWords(it.t).length === 1
export function speak(learning: string, it: TileItem) {
  if (canTile(it)) sayPhrase(learning, it.t)
  else if (tileWords(it.t).length === 1) sayWord(learning, it.t)
}
