// « Installer Capy » dans le menu : quand la montrer (branché par src/lib/installer.ts)

/** doigt : l'écran se touche. Les tablettes Android demandent la « version ordinateur » : elles se disent sous Linux. */
export const estAndroid = (agent, doigt) => /Android/.test(agent) || (doigt && /X11; Linux/.test(agent));

/**
 * appli : ouverte depuis son icône ; invite : le navigateur sait l'installer ; deja : installée sur cet appareil.
 * @returns {'bouton' | 'consigne' | null}
 */
export function ligneInstaller({ appli, android, invite, deja }) {
  if (appli || !android) return null;
  return invite ? "bouton" : deja ? null : "consigne";
}
