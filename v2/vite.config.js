// Compilation autonome dans v2/dist. Le serveur habituel sert aussi /Capy/v2/ en développement.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { questLines } from './arrival.js'
import { sites } from './valley.js'
import { COURSES } from '../js/lessons.js'
import { phraseUrl } from '../js/voice.js'

export default {
  root: import.meta.dirname,
  base: '/Capy/v2/',
  publicDir: false,
  plugins: [{
    name: 'capy-v2-assets',
    apply: 'build',
    generateBundle() {
      const files = new Set(questLines.map(line=>phraseUrl('lingala',line.t,line.who)))
      for (const {scene} of sites) {
        const lesson = COURSES.lingala.lessons.find(l => l.id === scene)
        if (!lesson?.verified || !lesson.scene?.verified) continue
        for (const line of lesson.scene.lines) files.add(phraseUrl('lingala',line.t,line.who))
      }
      for (const fileName of files) {
        const source = readFileSync(resolve(import.meta.dirname,'../public',fileName))
        this.emitFile({type:'asset',fileName,source})
      }
    },
  }],
}
