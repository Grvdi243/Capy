// Mot doux (migration 010) : une lettre écrite dans la langue que l'autre apprend.
//  - WriteNoteSheet (depuis Espionner) : la lettre + ce qu'elle veut dire, et ses dernières lettres
//    avec la traduction de l'autre ;
//  - LetterCard (accueil) : une enveloppe arrive tant qu'une lettre attend sa traduction ;
//  - LetterOverlay : on touche l'enveloppe, le cachet saute, le rabat s'ouvre, la lettre sort ;
//    écrite à la main (Caveat), signée. On propose sa traduction, puis on découvre le sens voulu.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Mail, X } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { api, NOTE_MAX } from '../lib/supabase'
import type { GameState, NoteIn } from '../lib/types'
import { useRetour } from '../lib/retour'
import { FICHE } from '../../js/retour.js'
import { playSfx } from '../../js/sfx.js'
import { Button, IconButton, cx } from './ui'
import { Sheet, sheetStyles as sh } from './Sheet'
import s from './Letters.module.css'

const MAX_PENDING = 3 // lettres sans réponse (send_note)

// ---------------- Écrire ----------------
export function WriteNoteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, state } = useApp()
  return (
    <Sheet open={open} onClose={onClose} label={t.writeTitle(state!.partner!.name)}>
      <WriteBody onClose={onClose} />
    </Sheet>
  )
}

function WriteBody({ onClose }: { onClose: () => void }) {
  const { t, state, route, toast, notify } = useApp()
  const { busy, run } = useAction()
  const partner = state!.partner!
  const sent = state!.social?.notes_out ?? []
  const pending = sent.filter(n => !n.answer).length
  const [body, setBody] = useState('')
  const [meaning, setMeaning] = useState('')
  const ok = body.trim() && meaning.trim() && pending < MAX_PENDING
  const send = () => run(async () => {
    route((await api.sendNote(body, meaning)) as GameState)
    notify('social')
    playSfx('letter')
    toast(t.noteSent(partner.name))
    onClose()
  })
  return (
    <>
      <p className={sh.title}>{t.writeTitle(partner.name)}</p>
      <p className={sh.text}>{t.writeHint(partner.name)}</p>
      <label className={s.fieldLabel} htmlFor="note-body">{t.writeBody(t.inLang[partner.learning])}</label>
      <textarea id="note-body" className={cx(s.area, s.hand)} rows={3} maxLength={NOTE_MAX} value={body} onChange={e => setBody(e.target.value)} />
      <label className={s.fieldLabel} htmlFor="note-meaning">{t.writeMeaning}</label>
      <textarea id="note-meaning" className={s.area} rows={2} maxLength={NOTE_MAX} value={meaning} onChange={e => setMeaning(e.target.value)} />
      {pending >= MAX_PENDING && <p className={s.warn}>{t.writeWaiting(partner.name)}</p>}
      <Button loading={busy} disabled={!ok} onClick={send}><Mail size={20} strokeWidth={2.5} aria-hidden /> {t.writeSend}</Button>
      {sent.length > 0 && (
        <div className={s.sent}>
          <p className={s.fieldLabel}>{t.sentTitle}</p>
          {sent.slice(0, 3).map(n => (
            <div key={n.id} className={s.sentItem}>
              <p className={s.hand}>{n.body}</p>
              <p className={s.sentAnswer}>{n.answer ? t.sentAnswer(n.answer) : t.sentPending}</p>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

// ---------------- Recevoir : l'enveloppe sur l'accueil ----------------
export function LetterCard() {
  const { t, state } = useApp()
  const waiting = (state!.social?.notes_in ?? []).filter(n => !n.answer)
  const [reading, setReading] = useState<NoteIn | null>(null)
  const note = waiting[waiting.length - 1] // la plus ancienne d'abord
  const count = waiting.length
  // Une lettre vient d'arriver : petite sonnerie
  const seen = useRef(count)
  useEffect(() => {
    if (count > seen.current) playSfx('letter')
    seen.current = count
  }, [count])
  return (
    <>
      <AnimatePresence>
        {note && (
          <motion.button
            key="letter" className={s.card} onClick={() => setReading(note)}
            initial={{ opacity: 0, y: -16, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} exit={{ opacity: 0, scale: .9 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
          >
            <MiniEnvelope initial={state!.partner!.name[0]} />
            <span className={s.cardText}>
              <span className={s.cardTitle}>{t.letterFrom(state!.partner!.name)}</span>
              <span className={s.cardSub}>{count > 1 ? t.lettersWaiting(count) : t.letterTap}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
      <LetterOverlay note={reading} onClose={() => setReading(null)} />
    </>
  )
}

function MiniEnvelope({ initial }: { initial: string }) {
  return (
    <svg className={s.mini} viewBox="0 0 64 44" aria-hidden>
      <rect x="2" y="2" width="60" height="40" rx="4" className={s.svgBack} />
      <path d="M2 42 L32 22 L62 42" className={s.svgLine} />
      <path d="M2 2 L32 26 L62 2" className={s.svgFlap} />
      <circle cx="32" cy="25" r="8" className={s.svgSeal} />
      <text x="32" y="29" className={s.svgSealText}>{initial}</text>
    </svg>
  )
}

// ---------------- Recevoir : ouvrir, lire, traduire ----------------
type Phase = 'closed' | 'opening' | 'reading'

function LetterOverlay({ note, onClose }: { note: NoteIn | null; onClose: () => void }) {
  useRetour(note !== null, onClose, FICHE)
  return createPortal(
    <AnimatePresence>
      {note && (
        <motion.div key={note.id} className={s.overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <LetterBody note={note} onClose={onClose} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

function LetterBody({ note, onClose }: { note: NoteIn; onClose: () => void }) {
  const { t, state, route, toast } = useApp()
  const { busy, run } = useAction()
  const partner = state!.partner!.name
  // Déjà ouverte une fois : on retrouve la lettre dépliée, sans rejouer l'ouverture
  const [phase, setPhase] = useState<Phase>(note.opened ? 'reading' : 'closed')
  const [answer, setAnswer] = useState('')
  // La version à jour (traduction envoyée, sens révélé) vient de l'état serveur
  const live = state!.social?.notes_in.find(n => n.id === note.id) ?? note
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const open = () => {
    if (phase !== 'closed') return
    setPhase('opening')
    playSfx('seal')
    playSfx('envelope', { delay: .25 })
    api.openNote(note.id).then(st => route(st as GameState), () => { /* rien : on la relira */ })
    window.setTimeout(() => setPhase('reading'), reduce ? 50 : 1500)
  }
  const send = () => run(async () => {
    const before = state!.me!.coins
    const next = (await api.answerNote(note.id, answer)) as GameState
    route(next)
    const gain = next.me!.coins - before
    playSfx(gain > 0 ? 'coins' : 'good')
    if (gain > 0) toast(t.letterThanks(gain))
  })

  return (
    <div className={s.stage}>
      <IconButton className={s.close} label={t.close} onClick={onClose}><X size={22} strokeWidth={2.75} /></IconButton>

      {phase !== 'reading' ? (
        <button className={s.envWrap} onClick={open} aria-label={t.letterOpen}>
          <div className={s.envelope}>
            <div className={s.envBack} />
            {/* La lettre, pliée dans l'enveloppe : elle sort quand le rabat est ouvert */}
            <motion.div
              className={s.envLetter}
              animate={phase === 'opening' ? { y: '-62%' } : { y: '0%' }}
              transition={{ delay: .7, duration: .6, ease: [.2, .8, .2, 1] }}
            >
              <span className={s.hand}>{note.body.split('\n')[0]}</span>
            </motion.div>
            <svg className={s.envFront} viewBox="0 0 300 190" preserveAspectRatio="none" aria-hidden>
              <path d="M2 188 L150 92 L298 188 Z" />
              <path d="M2 4 L2 188 L150 92 Z" />
              <path d="M298 4 L298 188 L150 92 Z" />
            </svg>
            {/* Le rabat bascule vers l'arrière ; passé à la verticale, il est derrière la lettre */}
            <motion.div
              className={s.flap}
              initial={false}
              animate={phase === 'opening' ? { rotateX: 180, zIndex: 0 } : { rotateX: 0, zIndex: 4 }}
              transition={{ rotateX: { delay: .2, duration: .55, ease: 'easeInOut' }, zIndex: { delay: .45 } }}
            >
              <svg viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden><path d="M2 2 L298 2 L150 106 Z" /></svg>
            </motion.div>
            <motion.span
              className={s.seal}
              animate={phase === 'opening' ? { scale: [1, 1.25, 0], rotate: 25, opacity: [1, 1, 0] } : { scale: 1 }}
              transition={{ duration: .35 }}
            >
              {partner[0]}
            </motion.span>
          </div>
          {phase === 'closed' && (
            <motion.p className={s.tapHint} animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>
              {t.letterTap}
            </motion.p>
          )}
        </button>
      ) : (
        <motion.div className={s.reading} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 22 }}>
          <article className={s.paper}>
            <p className={cx(s.hand, s.body)}>{live.body}</p>
            <p className={cx(s.hand, s.signature)}>{partner}</p>
          </article>

          {live.answer ? (
            <motion.div className={s.reveal} initial={{ scale: .9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <p className={s.revealLabel}>{t.yourTranslation}</p>
              <p className={s.revealText}>{live.answer}</p>
              <p className={s.revealLabel}>{t.meaningWas(partner)}</p>
              <p className={cx(s.revealText, s.meaning)}>{live.meaning}</p>
              <Button onClick={onClose}>{t.done}</Button>
            </motion.div>
          ) : (
            <div className={s.translate}>
              <label className={s.fieldLabel} htmlFor="note-answer">{t.translateLabel}</label>
              <textarea id="note-answer" className={s.area} rows={2} maxLength={NOTE_MAX} value={answer} onChange={e => setAnswer(e.target.value)} />
              <Button loading={busy} disabled={!answer.trim()} onClick={send}>{t.translateSend}</Button>
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}
