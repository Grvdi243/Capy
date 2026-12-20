extends RefCounted

# Les données du récit décident des branches. Aucun texte affiché n'entre dans l'état.
var recit: Dictionary
var etape := ""
var actuel := ""
var faits := {}
var memoire := {}
var position := Vector3.ZERO
var angle := 0.0
var journal := {"ouvertures": [], "etapes": [], "erreurs": {}, "aides": {}}
var fichier := ""


func _init(regles: Dictionary, chemin: String = "") -> void:
	recit = regles
	fichier = chemin
	if not fichier.is_empty():
		_restaurer()
	journal.ouvertures.append(Time.get_datetime_string_from_system())


func entrer(lieu: String, id: String) -> void:
	etape = lieu
	if not lieu in journal.etapes:
		journal.etapes.append(lieu)
	actuel = id


func noeud() -> Dictionary:
	return recit.get(actuel, {})


func noter_aide(id: String, niveau: int) -> void:
	journal.aides[id] = maxi(int(journal.aides.get(id, 0)), clampi(niveau, 0, 5))


func erreur() -> void:
	journal.erreurs[etape] = int(journal.erreurs.get(etape, 0)) + 1


func avancer(choix: String = "") -> void:
	var ligne := noeud()
	if ligne.is_empty():
		return
	if choix.is_empty():
		if ligne.has("suite"):
			actuel = ligne.suite
		return
	if not ligne.get("choix", {}).has(choix):
		return
	if ligne.has("solution") and choix != ligne.solution:
		erreur()
	elif ligne.has("memoire"):
		memoire[ligne.memoire] = ligne.valeurs[choix]
	actuel = ligne.choix[choix]


func examiner(lieu: String, point: String, recherche: Dictionary) -> void:
	if not recherche.descriptions.has(point):
		return
	entrer(lieu, recherche.descriptions[point])
	if point == recherche.solution:
		faits[recherche.objet] = true
	else:
		erreur()


func sauvegarder() -> bool:
	if fichier.is_empty():
		return true
	var donnees := {
		"version": 1, "etape": etape, "actuel": actuel, "faits": faits, "memoire": memoire,
		"position": [position.x, position.y, position.z], "angle": angle, "journal": journal
	}
	var temporaire := fichier + ".tmp"
	var sortie := FileAccess.open(temporaire, FileAccess.WRITE)
	if sortie == null:
		return false
	var ok := sortie.store_string(JSON.stringify(donnees))
	sortie.close()
	if not ok or DirAccess.rename_absolute(temporaire, fichier) != OK:
		return false
	if OS.has_feature("web"):
		JavaScriptBridge.force_fs_sync()
	return true


func _restaurer() -> void:
	if not FileAccess.file_exists(fichier):
		return
	var lecteur := JSON.new()
	if lecteur.parse(FileAccess.get_file_as_string(fichier)) != OK:
		return
	var d: Variant = lecteur.data
	if not d is Dictionary or d.get("version") != 1 or not d.get("journal") is Dictionary:
		return
	if not d.get("position") is Array or d.position.size() != 3:
		return
	if not d.get("faits") is Dictionary or not d.get("memoire") is Dictionary:
		return
	if not d.journal.get("ouvertures") is Array or not d.journal.get("etapes") is Array:
		return
	if not d.journal.get("erreurs") is Dictionary or not d.journal.get("aides") is Dictionary:
		return
	if not d.get("actuel") is String or (d.actuel != "" and not recit.has(d.actuel)):
		return
	for valeur in d.position + [d.get("angle")]:
		if not (valeur is int or valeur is float) or not is_finite(valeur):
			return
	if not d.get("etape") is String:
		return
	position = Vector3(d.position[0], d.position[1], d.position[2])
	angle = d.angle
	etape = d.etape
	actuel = d.actuel
	faits = d.faits
	memoire = d.memoire
	for cle in journal:
		journal[cle] = d.journal[cle]
