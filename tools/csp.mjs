// La liste de ce que l'app a le droit de charger (Content-Security-Policy), posée dans la page à la construction :
// même si un texte piégé passait un jour dans la page, le navigateur refuserait d'exécuter son code
// ou d'envoyer quoi que ce soit ailleurs que chez Supabase. GitHub Pages ne permet pas d'en-têtes : d'où la balise.
// Nouveau service appelé par l'app (fetch, image, son d'un autre site) : l'ajouter ici, sinon il est bloqué EN LIGNE.
import { createHash } from 'node:crypto'

export function politique(html, supabaseUrl) {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(m => `'sha256-${createHash('sha256').update(m[1].replaceAll('\r\n', '\n')).digest('base64')}'`) // les petits scripts d'index.html, fins de ligne lues comme le navigateur
  return [
    "default-src 'self'",
    `script-src 'self' ${scripts.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",        // les animations posent des styles
    "img-src 'self' data: blob:",              // blob : les textures des modèles 3D
    "media-src 'self' blob:",
    "font-src 'self' data:",
    `connect-src 'self' blob: data: ${supabaseUrl} ${supabaseUrl.replace('https:', 'wss:')}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ')
}

export const csp = supabaseUrl => ({
  name: 'csp', apply: 'build',
  transformIndexHtml: {
    order: 'post',
    // Juste après l'encodage : avant tout script, et l'encodage reste dans les premiers octets
    handler: html => html.replace(/<meta charset="UTF-8" \/>/i, m => `${m}\n    <meta http-equiv="Content-Security-Policy" content="${politique(html, supabaseUrl)}" />`),
  },
})
