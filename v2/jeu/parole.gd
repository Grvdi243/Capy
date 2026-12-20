extends Control

signal choisi(id: String)
signal suite
signal aide(id: String, niveau: int)

var _textes: Dictionary
var _fr: Dictionary
var _interface: Dictionary
var _prenom: String
var _langue: String
var _id := ""
var voix_zone := {}


func _ready() -> void:
	%Suite.pressed.connect(suite.emit)


func preparer(textes: Dictionary, fr: Dictionary, prenom: String, langue: String = "es") -> void:
	_textes = textes
	_fr = fr
	_prenom = prenom
	_langue = langue
	_interface = JSON.parse_string(FileAccess.get_file_as_string(
		"res://contenu/%s/fr/parole.json" % langue))
	%Lire.text = _interface.lire
	%Indice.text = _interface.mot
	%Traduire.text = _interface.traduire
	%Suite.text = _interface.suite


func fermer() -> void:
	hide()
	$Voix.stop()
	_id = ""
	%Phrase.clear()
	%Sens.text = ""
	%Personnage.text = ""
	for element in [%Entete, %Reecouter, %Ralentir, %Lire, %Indice, %Traduire, %Phrase, %Sens, %Choix, %Suite]:
		element.hide()
	for bouton in %Choix.get_children():
		%Choix.remove_child(bouton)
		bouton.queue_free()


func raconter(texte: String) -> void:
	fermer()
	%Sens.text = _personnaliser(texte)
	%Sens.show()
	%Suite.show()
	show()


func autoriser_suite() -> void:
	%Suite.show()


func afficher(id: String, choix: Array, ecrit: bool = false) -> void:
	fermer()
	_id = id
	var replique: Dictionary = _textes[id]
	%Personnage.text = _prenom if replique.personnage == "joueur" else replique.personnage
	%Entete.show()
	%Reecouter.text = _interface.reecouter
	%Ralentir.text = _interface.ralentir
	if not ecrit and _textes.has("aide.joueur.repeter") and _textes.has("aide.joueur.ralentir"):
		%Reecouter.text = _textes["aide.joueur.repeter"].texte
		%Ralentir.text = _textes["aide.joueur.ralentir"].texte
	%Reecouter.visible = _jouer(replique.get("voix", ""))
	if ecrit or not %Reecouter.visible:
		_montrer_texte()
	for reponse in choix:
		var bouton := Button.new()
		var texte: String = _textes[reponse].texte if _textes.has(reponse) else _fr.objets[reponse]
		bouton.text = _personnaliser(texte)
		bouton.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		bouton.custom_minimum_size = Vector2(0, 48)
		bouton.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		bouton.pressed.connect(choisi.emit.bind(reponse))
		%Choix.add_child(bouton)
	%Choix.visible = not choix.is_empty()
	%Suite.visible = choix.is_empty()
	show()


func _personnaliser(texte: String) -> String:
	return texte.replace("{prénom}", _prenom)


func _jouer(fichier: String, vitesse: float = 1.0) -> bool:
	var chemin := "res://audio/voix/%s/%s" % [_langue, fichier]
	if fichier.is_empty():
		return false
	if voix_zone.has(fichier):
		var donnees := Marshalls.base64_to_raw(voix_zone[fichier])
		$Voix.stream = AudioStreamOggVorbis.load_from_buffer(donnees)
	elif ResourceLoader.exists(chemin):
		$Voix.stream = load(chemin)
	else:
		return false
	if $Voix.stream == null:
		return false
	$Voix.pitch_scale = vitesse
	$Voix.play()
	return true


func reecouter() -> void:
	if not %Reecouter.visible:
		return
	_jouer(_textes[_id].voix)
	%Ralentir.show()
	aide.emit(_id, 1)


func jouer_lent() -> void:
	if not %Reecouter.visible:
		return
	var replique: Dictionary = _textes[_id]
	if not _jouer(replique.get("lent", "")):
		# L'essai peut ne disposer que d'une seule prise.
		_jouer(replique.voix, 0.8)


func ralentir() -> void:
	if not %Ralentir.visible:
		return
	jouer_lent()
	%Lire.visible = not %Phrase.visible
	aide.emit(_id, 2)


func lire() -> void:
	if not %Lire.visible:
		return
	_montrer_texte()
	aide.emit(_id, 3)


func _montrer_texte() -> void:
	%Lire.hide()
	%Indice.show()
	%Phrase.show()
	var texte: String = _textes[_id].texte
	var debut := 0
	for mot in _textes[_id].mots:
		# Le découpage fourni fixe le sens de chaque mot. Conserver la ponctuation.
		var position_mot := texte.find(mot[0], debut)
		%Phrase.add_text(texte.substr(debut, position_mot - debut))
		%Phrase.push_meta(mot)
		%Phrase.add_text(_personnaliser(mot[0]))
		%Phrase.pop()
		debut = position_mot + mot[0].length()
	%Phrase.add_text(texte.substr(debut))


func _expliquer(mot: Array) -> void:
	if not %Phrase.visible:
		return
	%Indice.hide()
	%Sens.text = _interface.glose % [_personnaliser(mot[0]), _fr.gloses.get(mot[1], _interface.manque)]
	%Sens.show()
	%Traduire.show()
	aide.emit(_id, 4)


func traduire() -> void:
	if not %Traduire.visible:
		return
	%Sens.text = _personnaliser(_fr.traductions.get(_id, _interface.manque))
	%Traduire.hide()
	aide.emit(_id, 5)
