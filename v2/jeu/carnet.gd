extends Control

signal suite
signal recommencer

var _ui: Dictionary
var _journal: Dictionary
var _intro := false
var _fondu: Tween
@onready var _fond: Color = $Fond.color


func _ready() -> void:
	%Suivant.pressed.connect(_suivant)
	%Retour.pressed.connect(_premiere_page)
	%Fin.pressed.connect(_fin)
	%Rouvrir.pressed.connect(_premiere_page)
	%Exporter.pressed.connect(_exporter)
	%Rejouer.pressed.connect(_confirmation.bind(true))
	%Annuler.pressed.connect(_confirmation.bind(false))
	%Confirmer.pressed.connect(_recommencer)


func ouvrir_intro(textes: Dictionary, fr: Dictionary, langue: String = "es") -> void:
	_preparer(textes, fr, "", langue, true)


func ouvrir(textes: Dictionary, fr: Dictionary, prenom: String, journal: Dictionary,
		langue: String = "es") -> void:
	_preparer(textes, fr, prenom, langue, false)
	_journal = mesures(journal)
	var notes := PackedStringArray()
	for id in ["carnet.ines", "carnet.cahiers", "carnet.pont"]:
		notes.append(fr.narration[id])
	$Page/Mystere/Notes.text = "\n".join(notes)
	$Page/Mystere/Pensee.text = fr.narration["carnet.fin"]
	%Retour.text = _ui.retour
	%Fin.text = _ui.fin
	$Generique/Capy.text = _ui.jeu
	$Generique/ASuivre.text = _ui.suite
	%Rouvrir.text = _ui.rouvrir
	%Exporter.text = _ui.exporter
	%Rejouer.text = _ui.rejouer
	%Annuler.text = _ui.annuler
	%Confirmer.text = _ui.confirmer


func _preparer(textes: Dictionary, fr: Dictionary, prenom: String, langue: String, intro: bool) -> void:
	_intro = intro
	_journal = {}
	_ui = JSON.parse_string(FileAccess.get_file_as_string("res://contenu/%s/fr/carnet.json" % langue))
	%Suivant.text = _ui.continuer if intro else _ui.suivant
	$Page/Navigation/Indice.text = _ui.indice
	for bouton in %Tournures.get_children():
		%Tournures.remove_child(bouton)
		bouton.queue_free()
	%Tournures.columns = 1 if intro else 2
	for entree in _ui.tournures:
		if intro and not entree.get("intro", false):
			continue
		var replique: Dictionary = textes[entree.id]
		var texte: String = replique.texte.replace("{prénom}", prenom)
		var legende: String = fr.traductions[entree.id] if intro else _ui.lieux[entree.lieu]
		var bouton := _tournure(texte, legende, entree.lieu)
		bouton.pressed.connect(_ecouter.bind("res://audio/voix/%s/%s" % [langue, replique.voix]))
		%Tournures.add_child(bouton)
	_premiere_page()
	show()


func _tournure(texte: String, legende: String, lieu: String) -> Button:
	var bouton := Button.new()
	bouton.accessibility_name = texte
	bouton.accessibility_description = legende
	bouton.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bouton.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var ligne := HBoxContainer.new()
	ligne.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bouton.add_child(ligne)
	ligne.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 8)
	var chemin := "res://vignettes/%s.jpg" % lieu
	if not _intro and ResourceLoader.exists(chemin):
		var image := TextureRect.new()
		image.mouse_filter = Control.MOUSE_FILTER_IGNORE
		image.texture = load(chemin)
		image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		image.custom_minimum_size.x = 86
		ligne.add_child(image)
	var mots := VBoxContainer.new()
	mots.mouse_filter = Control.MOUSE_FILTER_IGNORE
	mots.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mots.alignment = BoxContainer.ALIGNMENT_CENTER
	mots.add_theme_constant_override("separation", 2)
	ligne.add_child(mots)
	var phrase := Label.new()
	phrase.text = texte
	phrase.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var contexte := Label.new()
	contexte.text = legende
	contexte.add_theme_font_size_override("font_size", 16)
	contexte.add_theme_color_override("font_color", Color(0.53, 0.94, 0.92))
	if _intro:
		phrase.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		contexte.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	mots.add_child(phrase)
	mots.add_child(contexte)
	return bouton


func _ecouter(chemin: String) -> void:
	$Voix.stream = load(chemin)
	$Voix.play()


func _premiere_page() -> void:
	$Voix.stop()
	if _fondu and _fondu.is_valid():
		_fondu.kill()
	$Fond.color = _fond
	$Generique.hide()
	$Page.show()
	$Page.modulate = Color.WHITE
	$Page/Titre.text = _ui.intro if _intro else _ui.titre
	%Tournures.show()
	$Page/Navigation/Indice.show()
	%Suivant.show()
	$Page/Mystere.hide()
	%Retour.hide()
	%Fin.hide()


func _suivant() -> void:
	$Voix.stop()
	if _intro:
		hide()
		suite.emit()
		return
	$Page/Titre.text = _ui.mystere
	%Tournures.hide()
	$Page/Navigation/Indice.hide()
	%Suivant.hide()
	$Page/Mystere.show()
	%Retour.show()
	%Fin.show()


func _fin() -> void:
	if _fondu and _fondu.is_valid():
		return
	_confirmation(false)
	$Generique/Capy.modulate = Color.TRANSPARENT
	$Generique/ASuivre.modulate = Color.TRANSPARENT
	%Actions.modulate = Color.TRANSPARENT
	%Notice.modulate = Color.TRANSPARENT
	for bouton in %Actions.get_children():
		bouton.disabled = true
	_fondu = create_tween()
	_fondu.tween_property($Fond, "color", Color.BLACK, 0.35)
	_fondu.parallel().tween_property($Page, "modulate", Color.TRANSPARENT, 0.35)
	_fondu.tween_callback($Page.hide)
	_fondu.tween_callback($Generique.show)
	_fondu.tween_property($Generique/Capy, "modulate", Color.WHITE, 0.3)
	_fondu.tween_property($Generique/ASuivre, "modulate", Color.WHITE, 0.3)
	_fondu.tween_property(%Actions, "modulate", Color.WHITE, 0.15)
	_fondu.parallel().tween_property(%Notice, "modulate", Color.WHITE, 0.15)
	_fondu.tween_callback(_activer_actions)


func _activer_actions() -> void:
	for bouton in %Actions.get_children():
		bouton.disabled = false


func _confirmation(active: bool) -> void:
	%Actions.visible = not active
	%Confirmation.visible = active
	%Notice.text = _ui.question if active else _ui.notice


func _recommencer() -> void:
	if %Confirmation.is_visible_in_tree():
		hide()
		recommencer.emit()


func _exporter() -> void:
	%Notice.text = exporter(_journal, _ui)


func mesures(journal: Dictionary) -> Dictionary:
	var selection := {}
	for cle in ["ouvertures", "etapes", "erreurs", "aides"]:
		if journal.has(cle):
			selection[cle] = journal[cle]
	return selection


func exporter(journal: Dictionary, libelles: Dictionary) -> String:
	var nom := "capy-journal-%s.json" % Time.get_datetime_string_from_system().replace(":", "-")
	var donnees := JSON.stringify(mesures(journal), "  ")
	if OS.has_feature("web"):
		JavaScriptBridge.download_buffer(donnees.to_utf8_buffer(), nom, "application/json")
		return libelles.telechargement % nom
	var chemin := "user://" + nom
	var fichier := FileAccess.open(chemin, FileAccess.WRITE)
	if fichier == null:
		return libelles.erreur
	var enregistre := fichier.store_string(donnees)
	fichier.close()
	return libelles.enregistre % ProjectSettings.globalize_path(chemin) if enregistre else libelles.erreur
