// Du service de géolocalisation à ce que Capy garde : le pays, et la ville seulement si on peut y croire. Pur, testé (tests/lieu.test.mjs).
export const RAYON = 50; // km : au-delà, la ville ne veut plus rien dire (une connexion mobile, souvent)

/** L'adresse de la personne : la première de x-forwarded-for. null si elle manque ou n'en est pas une (sinon, on chercherait celle du serveur). */
export function adresse(entete) {
  const ip = (entete ?? "").split(",")[0].trim();
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(ip) || (/^[0-9a-f:.]{3,45}$/i.test(ip) && ip.includes(":")) ? ip : null;
}

/** La réponse de GeoJS → { pays, ville?, rayon? } ; ni adresse, ni position, ni opérateur. */
export function lieuDe(r) {
  if (!/^[A-Z]{2}$/.test(r?.country_code ?? "")) return null;
  const rayon = Number(r.accuracy), ville = typeof r.city === "string" ? r.city.trim().slice(0, 60) : "";
  return { pays: r.country_code, ...(ville && rayon > 0 && rayon <= RAYON && { ville, rayon }) };
}
