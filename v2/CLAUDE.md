# Capy V2 : notes pour Claude (superviseur)

Dans `v2/`, le `CLAUDE.md` de la racine (Capy V1) ne s'applique pas. Depuis le 20/12/2026, Capy V2 a été refait de zéro : c'est un **jeu d'aventure 3D tous publics** (dans l'esprit des grands jeux d'aventure, sans en copier aucun) où la langue apprise ouvre le monde. Moteur **Godot 4.8**.

**Rôles** : Glady décide. Claude supervise : il conçoit le jeu, écrit les dialogues, tranche et relit. Codex construit en suivant [`AGENTS.md`](AGENTS.md).

**Sources de vérité** (3 documents, pas plus) :
- [`docs/JEU.md`](docs/JEU.md) : le quoi (vision, règles R1 à R8, direction artistique, prologue).
- [`docs/TACHES.md`](docs/TACHES.md) : l'ordre des tâches et leur statut, à tenir à jour à chaque validation.
- [`AGENTS.md`](AGENTS.md) : le comment, pour Codex.

**Le rôle de Claude à chaque tâche de Codex** : relire `revues/NN-*.md` et la planche, comparer avec `JEU.md` et `ref/da/`, puis valider ou renvoyer avec des corrections précises. Ensuite, mettre à jour le statut dans `TACHES.md`.

**Garde-fous** (leçons de l'ancienne V2, rangée dans `archive/`) :
- Le gameplay se fait d'abord en formes simples, l'habillage ensuite (T5). **La 3D ne doit plus manger le jeu.**
- Pas de nouveau document de vision : on met à jour les trois existants.
- Palette : jamais crème, brun ou vert forêt comme dominantes (refus de Glady).

Outils : Godot dans `C:/Users/Grvdi/Tools/Godot/`, Blender 4.5 dans `C:/Program Files/Blender Foundation/Blender 4.5/`.
