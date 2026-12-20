extends "res://socle.gd"

const SAUVEGARDE := "user://prologue.json"

var recherche: Dictionary
var prenom := ""
var traction := 0.0
var bloque := false
var tactile := false
var ecoute := false
var aide_en_cours := false
var precedent := ""
var zone_chargee := ""
var presentation: Tween

@onready var entree: Button = $Accueil.get_node("%Entree")
@onready var champ: LineEdit = $Accueil.get_node("%Prenom")


func _init() -> void:
	fichier = SAUVEGARDE


func _ready() -> void:
	if OS.has_feature("web"):
		var mode = JavaScriptBridge.eval("window.location.search")
		if mode in ["?essai", "?socle"]:
			var chemin := "res://essai.tscn" if mode == "?essai" else "res://socle.tscn"
			get_tree().change_scene_to_file.call_deferred(chemin)
			return
	initialiser("prologue", lire("res://recit.json"))
	ui = lire("res://contenu/%s/%s/interface.json" % [LANGUE, LANGUE_JOUEUR])
	recherche = lire("res://recherche.json")
	$Jour.preparer(self, session.faits.has("cle"))
	$Commandes/Mesure.hide()
	$Joueur.seuil_chute = -7.0
	$Joueur.en_dialogue = true
	$Parole/Voix.volume_db = -4
	$Commandes.hide()
	tactile = DisplayServer.is_touchscreen_available()
	for acteur in [$Ilario, $Merveille, $Junior, $Rocio, $Pilar]:
		acteur.global_position = point(acteur.name.to_lower())
	$MiseEnScene.preparer()
	for nom in ["ilario", "merveille", "junior", "porte", "corde"]:
		ajouter_zone(nom, 2.65)
	ajouter_zone("balcon", 5.2)
	for nom in recherche.descriptions:
		ajouter_zone(nom, 2.05)
	$Halles.global_position = point("junior")
	$Eau.global_position = point("riviere")
	$Accueil.get_node("%Titre").text = ui.jeu
	$Accueil.get_node("%Chapitre").text = ui.prologue
	$Accueil.get_node("%Confidentialite").text = ui.confidentialite
	champ.placeholder_text = ui.prenom
	entree.text = ui.entree if session.etape == "" else ui.reprendre
	if session.etape != "":
		var journal: Button = $Accueil.get_node("%Journal")
		var libelles := lire("res://contenu/%s/%s/carnet.json" % [LANGUE, LANGUE_JOUEUR])
		journal.text = libelles.exporter
		journal.show()
		journal.pressed.connect(func():
			var notice: Label = $Accueil.get_node("%Confidentialite")
			notice.custom_minimum_size.x = 390
			notice.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			notice.text = $Carnet.exporter(session.journal, libelles))
	entree.disabled = true
	champ.text_changed.connect(func(valeur: String): entree.disabled = valeur.strip_edges().is_empty())
	champ.text_submitted.connect(commencer)
	entree.pressed.connect(func(): commencer(champ.text))
	$Carnet.suite.connect(continuer)
	$Carnet.recommencer.connect(recommencer)
	$Parole/Voix.finished.connect(fin_ecoute)
	horizon(session.faits.has("sonne"))
	$Vue.position = point("ilario") + Vector3(-2, 2.8, 11)
	$Vue.look_at(point("ilario") + Vector3(0, 1.7, 0))
	$Vue.make_current()


func commencer(valeur: String) -> void:
	if pret or valeur.strip_edges().is_empty():
		return
	prenom = valeur.strip_edges()
	champ.release_focus()
	champ.clear()
	$Accueil.hide()
	$Parole.preparer(textes, fr, prenom, LANGUE)
	$Halles.play()
	$Eau.play()
	$Joueur/Pivot/Bras/Camera.make_current()
	if session.etape == "":
		session.entrer("intro", "intro.annonce")
	if session.faits.has("ouvert"):
		ouvrir_pont()
	if session.faits.has("tour"):
		$MiseEnScene.ouvrir_porte(false)
	elif session.faits.has("cle"):
		# Réparer les anciennes reprises coincées sur le trajet d'un palier à l'autre.
		var premier := point("palier1")
		var oppose := point("palier3")
		var lieu := session.position
		if lieu.x >= premier.x - 0.5 and lieu.x <= oppose.x + 0.5 and lieu.z < point("porte").z and lieu.z >= oppose.z - 0.5:
			session.position = point("porte") + Vector3.BACK
			session.angle = 0.0
	if session.actuel.begins_with("beffroi.ilario."):
		$Ilario.global_position = point("haut")
		$Monde/Enveloppe.hide()
	if session.faits.has("fin"):
		session.actuel = "@carnet"
	if int(session.faits.get("retours", 0)) >= 3:
		$Junior.position = point("escalier")
		zones.junior.position = point("escalier")
	reprendre()


func recommencer() -> void:
	pret = false
	var nouvelle := Partie.new(session.recit)
	nouvelle.fichier = fichier
	nouvelle.journal = session.journal
	nouvelle.entrer("intro", "intro.annonce")
	nouvelle.sauvegarder()
	get_tree().reload_current_scene()


func action(nom: String) -> String:
	var faits := session.faits
	match nom:
		"ilario":
			if not faits.has("ouvert"):
				return ui.parler
		"merveille":
			if faits.has("ouvert") and not faits.has("treille"):
				return ui.parler
		"balcon":
			if faits.has("treille") and not faits.has("balcon"):
				return ui.parler
		"junior":
			if faits.has("treille") and not faits.has("cle"):
				return ui.parler
		"porte":
			if not faits.has("tour"):
				return ui.ouvrir if faits.has("cle") else ui.lire
		"corde":
			if faits.has("tour") and not faits.has("sonne"):
				return ui.tirer
		_:
			if nom in recherche.descriptions and faits.has("indice") and not faits.has("cle"):
				return ui.examiner
	return ""


func interagir() -> void:
	if bloque or $Joueur.en_dialogue or action(cible).is_empty():
		return
	angle_avant = $Joueur/Pivot.rotation.y
	match cible:
		"ilario":
			session.entrer("pont", "pont.ilario.salut")
		"merveille":
			session.entrer("treille", "treille.merveille.accueil")
		"balcon":
			session.faits.balcon = true
			session.entrer("balcon", "balcon.rocio.tu_as_vu")
		"junior":
			if not session.faits.has("indice"):
				session.entrer("marche", "marche.junior.pardon")
			else:
				var n := mini(int(session.faits.get("retours", 0)), 2)
				session.faits.retours = n + 1
				var indices := ["dessous", "bleue", "la_bas"]
				session.entrer("marche", "marche.junior." + indices[n])
		"porte":
			if session.faits.has("cle"):
				monter()
				return
			session.entrer("affiches", "beffroi.affiche.vieille")
		"corde":
			return
		_:
			session.examiner("berge", cible, recherche)
			if session.faits.has("cle"):
				$Jour.assombrir()
	afficher()


func afficher() -> void:
	ecoute = false
	aide_en_cours = false
	if presentation:
		presentation.kill()
		presentation = null
	match session.actuel:
		"@aides":
			$Joueur.en_dialogue = true
			$Commandes.hide()
			$Parole.fermer()
			$Carnet.ouvrir_intro(textes, fr, LANGUE)
			enregistrer()
			return
		"@route", "@libre", "@ouvert", "@marche", "@indice":
			match session.actuel:
				"@ouvert":
					ouvrir_pont()
					angle_avant = 0.0
				"@marche":
					session.faits.treille = true
					angle_avant = PI
				"@indice":
					session.faits.indice = true
					angle_avant = PI
			session.actuel = ""
			if session.etape != "balcon":
				$Joueur/Pivot.rotation.y = angle_avant
				$Joueur/Pivot/Bras.rotation.x = -0.17
		"@carnet":
			if session.faits.has("fin"):
				$MiseEnScene.asseoir(false)
			session.faits.fin = true
			$Ilario.hide()
			session.entrer("carnet", "")
			$Parole.fermer()
			$Commandes.hide()
			$Joueur.en_dialogue = true
			$Carnet.ouvrir(textes, fr, prenom, session.journal, LANGUE)
			enregistrer()
			return
	$Noir.visible = session.actuel.begins_with("intro.")
	ecoute = session.actuel.begins_with("balcon.") and session.actuel != "balcon.ines"
	if OS.has_feature("web") and textes.has(session.actuel):
		var id := session.actuel
		await charger_zone(id.get_slice(".", 0))
		if session.actuel != id:
			return
	$Pensee.hide()
	for acteur in [$Ilario, $Junior, $Merveille]:
		acteur.get_node("Geste").hide()
	if session.actuel != "":
		match session.etape:
			"pont":
				cadrer_personne($Ilario)
			"treille":
				cadrer_personne($Merveille)
			"marche":
				cadrer_personne($Junior)
			"beffroi":
				if session.actuel.begins_with("beffroi.ilario"):
					cadrer_personne($Ilario)
	if session.actuel.begins_with("beffroi.ines."):
		$MiseEnScene.lire_lettre(session.actuel)
	$MiseEnScene.gestes(session.actuel)
	presenter(ecoute)
	gestes()
	if session.noeud().has("pensee"):
		pensee(fr.narration[session.noeud().pensee])


func pensee(texte: String) -> void:
	$Pensee.text = texte
	$Pensee.show()


func charger_zone(nom: String) -> void:
	# Seul le nom du lieu est demandé. Aucun choix ni identifiant de réplique ne sort.
	if nom == zone_chargee or nom not in ["intro", "treille", "balcon", "marche", "beffroi"]:
		return
	if not ecoute:
		bloquer()
		pensee(ui.chargement)
	var adresse: String = JavaScriptBridge.eval("new URL('.', window.location.href).href")
	var requete := HTTPRequest.new()
	add_child(requete)
	# Le navigateur a déjà décompressé la réponse HTTP.
	requete.accept_gzip = false
	requete.timeout = 8.0
	requete.body_size_limit = 4000000
	var pistes := {}
	if requete.request(adresse + "voix-%s-%s.json" % [LANGUE, nom]) == OK:
		var retour: Array = await requete.request_completed
		if retour[0] == HTTPRequest.RESULT_SUCCESS and retour[1] == 200:
			var contenu: PackedByteArray = retour[3]
			var lecteur := JSON.new()
			if lecteur.parse(contenu.get_string_from_utf8()) == OK and lecteur.data is Dictionary:
				pistes = lecteur.data
	requete.queue_free()
	# Une réponse tardive du balcon ne doit ni relancer la scène ni remplacer la voix de Junior.
	if session.actuel.get_slice(".", 0) != nom:
		return
	zone_chargee = nom
	$Parole.voix_zone = pistes
	bloque = false


func gestes() -> void:
	match session.actuel:
		"pont.ilario.montre_lettre":
			montrer($Ilario, $Joueur.position + Vector3.UP)
		"pont.ilario.regarde_ciel":
			montrer($Ilario, point("merveille") + Vector3.UP * 55)
		"pont.ilario.pas_carte", "pont.ilario.pas_journal":
			montrer($Ilario, $Joueur/Modele/Sac.global_position)
		"pont.ilario.merveille":
			montrer($Ilario, point("merveille"))
		"treille.merveille.beffroi_ferme":
			montrer($Merveille, point("corde"))
		"treille.merveille.en_bas":
			montrer($Merveille, point("escalier"))
		"treille.merveille.ton_nom":
			se_presenter()
		"marche.junior.dessous":
			montrer($Junior, $Junior.position + Vector3(1, -0.6, 0))
		"marche.junior.bleue":
			montrer($Junior, point("riviere"))
		"marche.junior.la_bas":
			var marche := create_tween().set_parallel()
			marche.tween_property($Junior, "position", point("escalier"), 1.8)
			marche.tween_property(zones.junior, "position", point("escalier"), 1.8)
			montrer($Junior, point("ilario"))


func montrer(acteur: Node3D, but: Vector3) -> void:
	var bras: Node3D = acteur.get_node("Geste")
	bras.show()
	bras.look_at(but)


func fin_ecoute() -> void:
	if ecoute and not aide_en_cours and not session.noeud().has("choix"):
		continuer()


func aider(id: String, niveau: int) -> void:
	# Laisser le temps d'étudier cette phrase, même une fois la voix terminée.
	if ecoute:
		aide_en_cours = true
	super.aider(id, niveau)
	if id == "treille.merveille.ton_nom" and niveau <= 2 or id == "treille.merveille.accueil" and niveau == 2:
		se_presenter()


func se_presenter() -> void:
	if presentation:
		presentation.kill()
	var voix: AudioStreamPlayer = $Parole/Voix
	var duree := voix.stream.get_length() if voix.playing else 2.0
	var coeur: Vector3 = $Merveille.position + Vector3(-0.2, 1.33, 0.35)
	montrer($Merveille, coeur)
	presentation = create_tween()
	presentation.tween_interval(duree * 0.64)
	presentation.tween_callback(montrer.bind($Merveille, $Joueur.position + Vector3.UP))


func continuer(choix: String = "") -> void:
	if bloque:
		return
	if ecoute:
		angle_avant = $Joueur/Pivot.rotation.y
	if session.actuel == "beffroi.ines.signature":
		bloquer()
		await $MiseEnScene.escalier(true)
		bloque = false
	elif session.noeud().get("choix", {}).get(choix) == "@carnet":
		bloquer()
		await $MiseEnScene.escalier(false)
		await $MiseEnScene.asseoir(true)
		bloque = false
	super.continuer(choix)


func bloquer() -> void:
	bloque = true
	$Commandes.relacher()
	$Commandes.hide()
	$Pensee.hide()
	$Parole.fermer()
	$Joueur.en_dialogue = true


func monter() -> void:
	enregistrer()
	bloquer()
	$MiseEnScene.ouvrir_porte(true)
	# Les paliers viennent du modèle Blender. La montée est guidée.
	$Joueur.set_physics_process(false)
	$Joueur.animations.play("run")
	$Joueur/Pivot/Bras.spring_length = 1.75
	for i in range(1, 6):
		var but := point("palier%d" % i)
		var axe: Vector3 = but - $Joueur.position
		var angle := atan2(-axe.x, -axe.z)
		$Joueur/Modele.rotation.y = angle
		$Joueur/Pivot.rotation.y = angle
		$Joueur/Pivot.position = Vector3.UP * 1.6
		await create_tween().tween_property($Joueur, "position", but, axe.length() / 6.0).finished
	$Joueur/Pivot.rotation.y = -0.58
	$Joueur/Pivot/Bras.spring_length = 4.5
	$Joueur.velocity = Vector3.ZERO
	$Joueur.set_physics_process(true)
	session.faits.tour = true
	session.position = $Joueur.position
	session.angle = $Joueur/Pivot.rotation.y
	session.entrer("beffroi", "")
	bloque = false
	afficher()


func horizon(visible_au_loin: bool) -> void:
	for objet in $Monde.get_children():
		if objet.name.begins_with("Lointain"):
			objet.visible = visible_au_loin


func sonner() -> void:
	bloquer()
	horizon(true)
	$Cloche.play()
	await $MiseEnScene.sonner()
	session.faits.sonne = true
	session.entrer("beffroi", "beffroi.ines.enveloppe")
	bloque = false
	afficher()


func _physics_process(delta: float) -> void:
	if not pret or bloque or $Joueur.en_dialogue:
		return
	super._physics_process(delta)
	if ecoute:
		if $Joueur.position.distance_to(point("balcon")) > 7.0:
			ecoute = false
			session.actuel = ""
			presenter(true)
		return
	if cible != precedent:
		precedent = cible
		if cible in ["ilario", "merveille", "balcon"] or (cible == "junior" and not session.faits.has("indice")):
			interagir()
			return
	if cible == "corde":
		pensee(ui.toucher if tactile else ui.clavier)
		var tenir: bool = Input.is_key_pressed(KEY_E) or $Commandes/Parler.button_pressed
		traction = traction + delta if tenir else 0.0
	else:
		traction = 0.0
		if $Joueur.position.z > 65:
			pensee(ui.tactile if tactile else ui.marcher)
		else:
			$Pensee.hide()
	$Commandes/Traction.visible = traction > 0
	$Commandes/Traction.value = traction * 100
	if traction >= 1.0:
		sonner()
