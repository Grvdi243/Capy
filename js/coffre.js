// Brouiller et relire les modèles des compagnons (AES-256-GCM, Web Crypto du navigateur et de Node).
// Pourquoi : la licence des modèles demande qu'on ne puisse pas les ouvrir ni les séparer de l'app. Les fichiers
// sont donc illisibles sans la clé, que la base ne donne qu'aux personnes connectées (migration 030).
// Fichier = 12 octets tirés au hasard (iv), puis le contenu chiffré et son sceau : abîmé, il est refusé.
const IV = 12;

/** La clé (32 octets en base64), sous une forme que la page ne peut pas ressortir. */
export function ouvrirCle(base64) {
  const octets = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  return crypto.subtle.importKey("raw", octets, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function chiffrer(octets, cle) {
  const iv = crypto.getRandomValues(new Uint8Array(IV));
  const boite = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, cle, octets));
  const tout = new Uint8Array(IV + boite.length);
  tout.set(iv); tout.set(boite, IV);
  return tout;
}
/** @returns {Promise<ArrayBuffer>} */
export async function dechiffrer(donnees, cle) {
  const tout = new Uint8Array(donnees);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: tout.subarray(0, IV) }, cle, tout.subarray(IV));
}
