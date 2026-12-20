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


func noter_ouverture() -> bool:
	# Une date par jour joué. Consulter le journal à l'accueil ne constitue pas un retour.
	var jour := Time.get_date_string_from_system()
	for ouverture in journal.ouvertures:
		if ouverture.begins_with(jour):
			return false
	journal.ouvertures.append(jour)
	return true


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
	if not d is Dictionary or not _compteur(d.get("version"), 1) or d.version != 1:
		return
	if not d.get("position") is Array or d.position.size() != 3:
		return
	if not d.get("faits") is Dictionary:
		return
	if not d.get("actuel") is String or (d.actuel != "" and not recit.has(d.actuel)):
		return
	for valeur in d.position + [d.get("angle")]:
		# La position et la rotation de Godot sont en simple précision.
		if not (valeur is int or valeur is float) or not is_finite(valeur) or absf(valeur) > 3.4e38:
			return
	var etapes := ["intro", "pont", "treille", "balcon", "affiches", "marche", "berge", "beffroi", "carnet"]
	if not d.get("etape") is String or (d.etape != "" and d.etape not in etapes):
		return
	position = Vector3(d.position[0], d.position[1], d.position[2])
	angle = d.angle
	etape = d.etape
	actuel = d.actuel

	# Un champ facultatif abîmé ne doit pas faire perdre le reste de la partie.
	for cle in ["ouvert", "treille", "balcon", "indice", "cle", "tour", "sonne", "fin"]:
		if d.faits.get(cle) is bool and d.faits[cle]:
			faits[cle] = true
	if _compteur(d.faits.get("retours"), 3):
		faits.retours = int(d.faits.retours)
	if d.get("memoire") is Dictionary:
		for ligne in recit.values():
			if ligne.has("memoire") and d.memoire.get(ligne.memoire) in ligne.valeurs.values():
				memoire[ligne.memoire] = d.memoire[ligne.memoire]
	if d.get("journal") is Dictionary:
		_restaurer_journal(d.journal, etapes)


func _compteur(valeur: Variant, maximum: int) -> bool:
	# Les nombres lus dans le JSON peuvent être des flottants.
	return (valeur is int or valeur is float) and valeur >= 0 and valeur <= maximum and int(valeur) == valeur


func _restaurer_journal(source: Dictionary, etapes: Array) -> void:
	if source.get("ouvertures") is Array:
		# Accepter également les anciennes dates sans heure.
		var date := RegEx.create_from_string(
			r"\A[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])" +
			r"([T ]([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9])?\z")
		for ouverture in source.ouvertures:
			if ouverture is String and date.search(ouverture) != null:
				journal.ouvertures.append(ouverture)
	if source.get("etapes") is Array:
		for lieu in source.etapes:
			if lieu in etapes and lieu not in journal.etapes:
				journal.etapes.append(lieu)
	if source.get("erreurs") is Dictionary:
		for lieu in source.erreurs:
			if lieu in etapes and _compteur(source.erreurs[lieu], 9_007_199_254_740_991):
				journal.erreurs[lieu] = int(source.erreurs[lieu])
	if source.get("aides") is Dictionary:
		for id in source.aides:
			if recit.has(id) and _compteur(source.aides[id], 5):
				journal.aides[id] = int(source.aides[id])
