const styles = [
  ['roll', 'Le rouleau', '#dcefe1', 'Ta proposition', 'Le mot roule vers le haut. La bulle reste en place pendant que la langue change.'],
  ['note', 'Le carnet', '#f4e3bf', 'Le carnet', 'Le mot apparaît de gauche à droite sur une feuille scotchée. Un trait rouge le souligne.'],
  ['bounce', 'Le rebond', '#f8dcd1', 'Le rebond', 'Les lettres rebondissent les unes après les autres, comme le ballon du renard.'],
  ['stamp', 'Le tampon', '#e7e5f6', 'Le tampon', 'Chaque salutation se pose d’un coup, comme un tampon sur une page de passeport.'],
  ['cards', 'Les cartes', '#d9ebf5', 'Les cartes', 'La carte du dessus bascule vers toi et dévoile la salutation suivante.'],
  ['air', 'La brise', '#dcebd0', 'La brise', 'Sans cadre, le mot flotte au-dessus du renard et repart doucement avec le vent.'],
]
const words = [
  ['fr', 'Français', 'Salut !'], ['es', 'Espagnol', '¡Hola!'], ['ln', 'Lingala', 'Mbote!'],
  ['it', 'Italien', 'Ciao!'], ['pt', 'Portugais', 'Olá!'], ['en', 'Anglais', 'Hi!'],
]
const show = document.querySelector('#show')
const options = document.querySelector('#options')
const pause = document.querySelector('#pause')
const video = document.querySelector('video')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const film = location.protocol === 'file:' ? '../../public/film/' : '../../film/'
video.poster = film + 'connexion.webp'
video.src = film + 'connexion.mp4'
let selected = 0, current = 0, timer
let paused = reduced.matches

function part(parent, tag, className = '') {
  const element = document.createElement(tag)
  element.className = className
  parent.append(element)
  return element
}

function draw(parent, style, index, animate = false) {
  const [lang, language, text] = words[index]
  const word = part(parent, 'span', 'word ' + style)
  const slot = style === 'roll' ? part(word, 'span', 'slot') : word
  const label = part(slot, 'span')
  label.lang = lang
  label.textContent = text
  const ease = 'cubic-bezier(.22,.74,.19,1)'
  function play(el, frames, duration, delay = 0) {
    if (animate) el.animate(frames, { duration, delay, easing: ease, fill: 'backwards' })
  }
  if (parent === show) document.querySelector('#language').textContent = language
  switch (style) {
    case 'roll': {
      if (!animate) break
      const old = part(slot, 'span')
      old.textContent = words[(index + words.length - 1) % words.length][2]
      old.animate({ transform: ['none', 'translateY(-105%) rotateX(68deg)'] }, { duration: 540, easing: ease, fill: 'forwards' })
      play(label, { transform: ['translateY(105%) rotateX(-68deg)', 'none'] }, 540)
      break
    }
    case 'note':
      play(label, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'] }, 800)
      play(part(word, 'i'), { transform: ['scaleX(0)', 'none'] }, 350, 540)
      break
    case 'bounce':
      label.textContent = ''
      Array.from(text).forEach((letter, i) => {
        const char = part(label, 'i')
        char.textContent = letter
        play(char, { opacity: [0, 1, 1, 1], transform: ['translateY(.4em)', 'translateY(-.46em)', 'translateY(.09em)', 'none'] }, 640, 78 * i)
      })
      break
    case 'stamp':
      play(word, { opacity: [0, 1, 1], transform: ['rotate(8deg) scale(1.7)', 'rotate(-11deg) scale(.93)', 'rotate(-11deg)'] }, 420)
      break
    case 'cards': {
      if (!animate) break
      const old = part(word, 'span')
      old.textContent = words[(index + words.length - 1) % words.length][2]
      old.animate({ transform: ['none', 'rotateX(-96deg)'], opacity: [1, 1, 0] }, { duration: 600, easing: 'ease-in-out', fill: 'forwards' })
      play(label, { transform: ['rotate(-10deg)', 'none'] }, 560)
      break
    }
    case 'air':
      for (let i = 0; i < 2; i++) play(part(word, 'i'), { transform: ['translate(-1em, .7em) rotate(-120deg)', 'none'] }, 1250, i * 120)
      if (animate) label.animate([
        { opacity: 0, transform: 'translate(-1.3em,.5em)', easing: 'ease-out' },
        { opacity: 1, transform: 'none', offset: .19 },
        { opacity: 1, transform: 'translate(.18em,-.12em)', offset: .83, easing: 'ease-in' },
        { opacity: 0, transform: 'translate(1.7em,-.55em)' },
      ], { duration: 2800 })
  }
}

function render(animate) {
  clearTimeout(timer)
  show.replaceChildren()
  draw(show, styles[selected][0], current, animate)
  if (!paused) timer = setTimeout(next, 2800)
}

function next() {
  current = (current + 1) % words.length
  render(!paused)
}

function choose(i) {
  selected = i
  Array.from(options.children).forEach((button, n) => button.setAttribute('aria-pressed', String(n === i)))
  document.querySelector('#name').textContent = styles[i][3]
  document.querySelector('#description').textContent = styles[i][4]
  render(!paused)
}

styles.forEach(([style, title, tint], i) => {
  const button = part(options, 'button', 'option')
  button.dataset.id = i ? '0' + i : 'Ton idée'
  button.style.setProperty('--tint', tint)
  button.setAttribute('aria-label', i ? i + '. ' + title : 'Ton idée, le rouleau')
  const sample = part(button, 'span', 'sample')
  sample.setAttribute('aria-hidden', 'true')
  draw(sample, style, i)
  button.append(title)
  button.onclick = () => choose(i)
})

function playback(stop) {
  paused = stop
  pause.textContent = paused ? 'Lecture' : 'Pause'
  if (paused) video.pause()
  else video.play().catch(() => {})
  render(false)
}
pause.onclick = () => playback(!paused)
document.querySelector('#next').onclick = next
reduced.onchange = event => playback(event.matches)
choose(0)
playback(paused)
