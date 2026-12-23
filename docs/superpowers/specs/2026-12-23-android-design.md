# Capy sur Android (conception)

Validé par Glady le 23/12/2026 : installation **depuis le menu de l'app**, pas de Play Store.

**Pourquoi** : que les proches sur Android jouent comme sur iPhone, avec l'icône sur l'écran d'accueil.

## Ce qu'on construit
1. **« Installer Capy »**, première ligne du menu, sur Android seulement.
   - Le navigateur sait installer (`beforeinstallprompt`) : bouton « Installer », qui ouvre la demande d'Android.
   - Sinon : une phrase dit comment faire dans Chrome.
   - Rien si Capy est ouverte depuis son icône, ou si elle vient d'être installée sur cet appareil.
2. **La touche (ou le geste) Retour**, dans cet ordre : fiche, lettre ou menu ouvert → on le ferme ; mode Aménager → on le termine ;
   étape d'inscription → la précédente ; duel en cours → la confirmation d'abandon, jamais une sortie directe ;
   écran → celui d'avant (la boutique revient d'où l'on vient). Depuis l'accueil : Android quitte l'app.
   Leçon quittée : elle se reprend (déjà en place, `quizSave.ts`).
3. **Le badge des notifications** : le logo en silhouette transparente (Android n'en garde que la forme).
4. **Contrôle de l'affichage** aux tailles d'écran Android.

## Approches
- **Installation** : depuis le navigateur (choisi) ; Play Store (écarté par Glady) ; Capacitor (une deuxième app à maintenir, inutile ici).
- **Retour** : `CloseWatcher` (choisi : fait pour la touche Retour d'Android, ne touche pas à l'historique) ;
  `history.pushState` (écarté : l'adresse est déjà réécrite par le lien de mot de passe, et le geste de bord de l'iPhone changerait de sens).
  Navigateur sans `CloseWatcher` : Retour quitte l'app, comme avant.

## Limites
- iPhone : rien ne change. Ordinateur : Échap suit la même règle que Retour (avant : fiches et menu seulement).
- Fluidité de la 3D, clavier, barre de gestes : à essayer sur un vrai téléphone Android.
