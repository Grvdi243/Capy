extends SceneTree

# Lecture réelle des scènes, avec le même déplacement et les mêmes choix que sur téléphone.
var jeu: Node
var joueur: CharacterBody3D
var panneau: Control
var dossier: String
var erreurs := false
var film := false
var rapide := false
var socle := false
var vignettes := false
var termine := false


func _initialize() -> void:
	# Le pilote virtuel laisse la bande-son au film sans la jouer sur le PC.
	if AudioServer.get_driver_name() != "Dummy":
		AudioServer.set_bus_mute(0, true)
	print("Parcours silencieux · pilote ", AudioServer.get_driver_name())
	var args := OS.get_cmdline_user_args()
	dossier = args[0]
	erreurs = "erreurs" in args
	film = "film" in args
	rapide = "test" in args
	socle = "socle" in args
	vignettes = "vignettes" in args
	DirAccess.make_dir_recursive_absolute(dossier)
	lancer.call_deferred()


func verifier(ok: bool, raison: String) -> void:
	if not ok and not termine:
		termine = true
		printerr("Blocage ", raison, " | ", jeu.session.actuel, " | ", joueur.position, " | ", jeu.cible)
		quit(1)


func pause(duree: float = 0.4) -> void:
	await create_timer(duree if film else minf(0.13, duree)).timeout


func photo(nom: String) -> void:
	await pause(0.18)
	if rapide or film:
		return
	if vignettes and nom in ["arche", "treille", "marche", "chambre"]:
		var vue: Camera3D = jeu.get_node("Vue")
		var lieu := nom
		match nom:
			"arche":
				lieu = "pont"
				vue.position = jeu.point("riviere") + Vector3(15, 2, 1)
				vue.look_at(jeu.point("riviere") + Vector3.UP * 1.5)
			"treille":
				vue.position = jeu.point("merveille") + Vector3(3.9, 2.8, 8)
				vue.look_at(jeu.point("merveille") + Vector3.UP * 1.65)
			"marche":
				vue.position = jeu.point("junior") + Vector3(-6, 2, -6.8)
				vue.look_at(jeu.point("junior") + Vector3.UP * 1.7)
			"chambre":
				lieu = "beffroi"
				vue.position = jeu.point("corde") + Vector3(-1, 1.2, 4)
				vue.look_at(jeu.point("corde") + Vector3.UP * 1.8)
		jeu.get_node("Commandes").hide()
		vue.make_current()
		await RenderingServer.frame_post_draw
		var vignette := root.get_texture().get_image()
		vignette.resize(320, 180, Image.INTERPOLATE_LANCZOS)
		DirAccess.make_dir_recursive_absolute("res://vignettes")
		verifier(vignette.save_jpg("res://vignettes/%s.jpg" % lieu, 0.94) == OK, lieu)
		jeu.get_node("Joueur/Pivot/Bras/Camera").make_current()
		jeu.get_node("Commandes").show()
		await process_frame
	await RenderingServer.frame_post_draw
	var image := root.get_texture().get_image()
	var chemin := "%s/%dx%d-%s.png" % [dossier, image.get_width(), image.get_height(), nom]
	verifier(image.save_png(chemin) == OK, chemin)
	print(nom, " ", joueur.position, " | ", jeu.session.actuel, " | ",
		RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " primitives | ",
		RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " appels")


func aller(x: float, z: float, auto := "") -> void:
	var but := Vector2(x, z)
	var pivot := joueur.get_node("Pivot")
	var reste := 2000
	while reste > 0 and not termine:
		var ecart := but - Vector2(joueur.position.x, joueur.position.z)
		if ecart.length() < 0.32 or (auto != "" and jeu.session.actuel == auto):
			break
		if joueur.en_dialogue:
			verifier(false, "dialogue inattendu vers " + str(but))
			return
		var angle := atan2(-ecart.x, -ecart.y)
		pivot.rotation.y = lerp_angle(pivot.rotation.y, angle, 0.12)
		joueur.direction_tactile = ecart.normalized().rotated(pivot.rotation.y)
		reste -= 1
		await physics_frame
	joueur.direction_tactile = Vector2.ZERO
	await pause(0.22)
	verifier(reste > 0, "trajet vers " + str(but))
	if auto != "":
		verifier(jeu.session.actuel == auto, auto)


func repondre(choix: String = "") -> void:
	var voix: AudioStreamPlayer = panneau.get_node("Voix")
	if film and voix.playing:
		await pause(voix.stream.get_length() + 0.35)
	else:
		await pause(2.4)
	if choix == "":
		var suite: Button = panneau.get_node("%Suite")
		verifier(suite.is_visible_in_tree(), "suite")
		suite.pressed.emit()
	else:
		var numero: int = jeu.session.noeud().choix.keys().find(choix)
		verifier(numero >= 0, choix)
		if numero >= 0:
			panneau.get_node("%Choix").get_child(numero).pressed.emit()
	await pause(0.16)


func aider() -> void:
	panneau.reecouter()
	await pause()
	panneau.ralentir()
	await pause()
	panneau.lire()
	await pause()
	panneau.get_node("%Phrase").meta_clicked.emit(jeu.textes[jeu.session.actuel].mots[0])
	await pause()
	panneau.traduire()
	await pause()
	verifier(jeu.session.journal.aides.get(jeu.session.actuel) == 5, "aides")


func examiner(nom: String) -> void:
	verifier(jeu.cible == nom, nom)
	jeu.get_node("Commandes/Parler").pressed.emit()
	await pause()


func toucher(position: Vector2, appui: bool) -> void:
	var doigt := InputEventScreenTouch.new()
	doigt.position = root.get_final_transform() * position
	doigt.pressed = appui
	Input.parse_input_event(doigt)


func etudier_au_balcon() -> void:
	if rapide:
		await aider()
		return
	var angle: float = joueur.get_node("Pivot").rotation.y
	var id: String = jeu.session.actuel
	var niveau := 0
	for nom in ["%Reecouter", "%Ralentir", "%Lire", "%Phrase", "%Traduire"]:
		var element: Control = panneau.get_node(nom)
		verifier(element.is_visible_in_tree(), nom)
		var zone := element.get_global_rect()
		var debut := zone.position + Vector2(26, 14) if nom == "%Phrase" else zone.get_center()
		toucher(debut, true)
		await pause(0.08)
		# Simuler un léger glissement pendant le toucher d'un mot ou d'un bouton.
		var glisse := InputEventScreenDrag.new()
		glisse.relative = Vector2(7, 0)
		glisse.position = root.get_final_transform() * (debut + glisse.relative)
		Input.parse_input_event(glisse)
		await pause()
		verifier(joueur.direction_tactile == Vector2.ZERO, "joystick pendant la lecture")
		verifier(joueur.get_node("Pivot").rotation.y == angle, "caméra pendant la lecture")
		toucher(debut + glisse.relative, false)
		await pause()
		niveau += 1
		verifier(jeu.session.journal.aides.get(id) == niveau, "aide tactile " + nom)
		if niveau >= 3:
			await photo(["balcon-lecture", "balcon-glose", "balcon-traduction"][niveau - 3])
	verifier(panneau.get_node("%Sens").text == jeu.fr.traductions[id], "traduction du balcon")


func lancer() -> void:
	var scene: PackedScene = load("res://socle.tscn" if socle else "res://prologue.tscn")
	jeu = scene.instantiate()
	jeu.fichier = ""
	root.add_child(jeu)
	joueur = jeu.get_node("Joueur")
	panneau = jeu.get_node("Parole")
	await pause(1.0)
	if socle:
		joueur.direction_tactile = Vector2(0, -0.5)
		for i in 168:
			await physics_frame
		joueur.direction_tactile = Vector2.ZERO
		await photo("socle")
		await examiner("ilario")
		await repondre("pont.objet.carte")
		await photo("reprise")
		await aider()
		await photo("gloses")
		await repondre("pont.objet.lettre")
		await repondre()
		await aller(0, -9)
		await photo("passage")
		verifier(jeu.session.faits.has("ouvert"), "pont")
		await terminer()
		return
	var carnet := jeu.get_node("Carnet")
	jeu.champ.text = "Camille"
	jeu.champ.text_changed.emit("Camille")
	await photo("accueil")
	jeu.entree.pressed.emit()
	for i in 6:
		await repondre()
	await photo("aides")
	carnet.get_node("%Suivant").pressed.emit()
	await photo("route")
	await aller(0, 15)
	await photo("pont")
	await aller(0, 2, "pont.ilario.salut")
	await photo("salut")
	if erreurs:
		for id in ["matin", "nuit"]:
			await repondre("pont.joueur.salut_" + id)
			await repondre()
		await aider()
	await repondre("pont.joueur.salut_soir")
	await photo("objets")
	if erreurs:
		for id in ["carte", "journal"]:
			await repondre("pont.montrer." + id)
			await repondre()
		await aider()
	await repondre("pont.montrer.lettre")
	for i in 3:
		await repondre()
	await aller(0, -46)
	await photo("place")
	if erreurs:
		await aller(3.7, -55)
		await aller(6.75, -66)
		await examiner("porte")
		await photo("avis")
		await repondre()
		await repondre()
		await aller(3.7, -55)
		await aller(0, -46)
	await aller(-12.4, -47)
	await aller(-12.4, -66)
	await photo("treille")
	await aller(-12.4, -74, "treille.merveille.accueil")
	if erreurs:
		for id in ["viens_pont", "ai_lettre"]:
			await repondre("treille.joueur." + id)
			await repondre()
		await aider()
	await repondre("treille.joueur.prenom")
	await repondre("treille.joueur.non_merci" if erreurs else "treille.joueur.oui_merci")
	await create_timer(0.65).timeout
	verifier(jeu.get_node("Monde/Bol").visible, "bol")
	verifier(jeu.get_node("Monde/Couvercle").visible == erreurs, "bol de côté")
	verifier(jeu.get_node("Monde/Bol/Vapeur").emitting != erreurs, "soupe servie")
	await photo("soupe")
	await repondre()
	await repondre("treille.joueur.ou_cloche")
	await repondre()
	await repondre("treille.joueur.ou_marche")
	await repondre()
	await aller(-12.4, -47)
	await aller(4, -55)
	await aller(12.5, -46, "balcon.rocio.tu_as_vu")
	await photo("balcon")
	if erreurs:
		await etudier_au_balcon()
	if film:
		for i in 260:
			if jeu.session.actuel == "balcon.pilar.salut":
				break
			await create_timer(0.1).timeout
	else:
		for i in 5:
			await repondre()
	await repondre("balcon.joueur.salut")
	await repondre()
	await aller(16.1, -40)
	await aller(16.1, -35)
	await aller(21, -32)
	joueur.get_node("Pivot").rotation.y = -2.72
	await photo("marche")
	await aller(23.8, -27, "marche.junior.pardon")
	await repondre()
	if erreurs:
		for id in ["viens_pont", "ai_lettre"]:
			await repondre("marche.joueur." + id)
			await repondre()
		await aider()
	await repondre("marche.joueur.prenom")
	if erreurs:
		for id in ["ou_soupe", "ou_merveille"]:
			await repondre("marche.joueur." + id)
			await repondre()
		await aider()
	await repondre("marche.joueur.ou_cle")
	await repondre("marche.joueur.qui")
	await repondre("marche.joueur.quand")
	await repondre()
	await repondre()
	if erreurs:
		await aider()
	await photo("indice")
	await repondre()
	await repondre("marche.joueur.promets")
	await repondre()
	if erreurs:
		for indice in ["dessous", "bleue", "la_bas"]:
			await examiner("junior")
			verifier(jeu.session.actuel == "marche.junior." + indice, indice)
			await repondre()
	await aller(22.3, -26)
	await aller(24, -20)
	await aller(24, -1.5)
	await aller(13, -1.5)
	await photo("arche")
	if erreurs:
		await aller(10, 0.35)
		await examiner("dehors")
		await repondre()
	await aller(2.6, -1.7)
	if erreurs:
		await aller(2, -3.75)
		await examiner("jaune")
		await repondre()
		await aller(2, 0)
		await examiner("rouge")
		await repondre()
	await aller(2.6, 3.75)
	await aller(1.99, 3.75)
	await examiner("bleue")
	await photo("cle")
	await repondre()
	await repondre()
	await aller(6, -1.25)
	await aller(24, -1.25)
	await aller(24, -21.4)
	await aller(21.3, -27)
	await aller(21.3, -35.2)
	await aller(16, -37)
	await aller(16, -48)
	await aller(7, -58)
	await photo("beffroi")
	await aller(6.75, -66.3)
	await examiner("porte")
	await create_timer(10.2).timeout
	await photo("chambre")
	await aller(7.1, -73.3)
	await aller(11.9, -74.8)
	verifier(jeu.cible == "corde", "corde")
	if erreurs and not rapide:
		var corde: Vector2 = jeu.get_node("Commandes/Parler").get_global_rect().get_center()
		toucher(corde, true)
		await create_timer(0.35).timeout
		verifier(jeu.traction > 0.0 and not jeu.bloque, "traction tactile")
		toucher(corde, false)
		await pause()
		verifier(not jeu.bloque and jeu.traction == 0.0, "relâcher la corde")
		toucher(corde, true)
		await create_timer(1.4).timeout
		toucher(corde, false)
	else:
		var touche := InputEventKey.new()
		touche.keycode = KEY_E
		touche.pressed = true
		Input.parse_input_event(touche)
		await create_timer(1.4).timeout
		touche = InputEventKey.new()
		touche.keycode = KEY_E
		Input.parse_input_event(touche)
	verifier(jeu.bloque and jeu.get_node("Cloche").playing, "sonnerie")
	await photo("cloche")
	await create_timer(2.2).timeout
	await photo("village")
	await create_timer(6.25).timeout
	await photo("panorama")
	await create_timer(1.0).timeout
	verifier(jeu.get_node("Monde/Enveloppe").visible and jeu.session.actuel == "beffroi.ines.enveloppe", "enveloppe")
	await photo("enveloppe")
	await repondre()
	verifier(not jeu.get_node("Monde/Enveloppe").visible, "lettre ouverte")
	await photo("vallee")
	for i in 5:
		await repondre()
	await create_timer(0.94).timeout
	await photo("retour")
	await create_timer(1.9).timeout
	await photo("ilario")
	await repondre()
	await repondre("beffroi.joueur.personne")
	for i in 4:
		await repondre()
	await repondre("beffroi.joueur.qui_ines")
	for i in 3:
		await repondre()
	await repondre("beffroi.joueur.bonne_nuit")
	await create_timer(4.0).timeout
	await photo("rebord")
	await create_timer(1.4).timeout
	verifier(jeu.session.faits.has("fin") and carnet.visible, "fin")
	var bilan: Dictionary = jeu.session.journal
	var attendues := {"pont": 4, "treille": 2, "marche": 4, "berge": 3} if erreurs else {}
	verifier(bilan.erreurs == attendues, "erreurs par lieu")
	verifier(bilan.etapes.back() == "carnet", "dernière étape")
	verifier(bilan.aides.size() == (7 if erreurs else 0), "nombre de répliques aidées")
	for niveau in bilan.aides.values():
		verifier(niveau == 5, "aide maximale")
	await photo("carnet")
	carnet.get_node("%Tournures").get_child(0).pressed.emit()
	await pause(3.0)
	carnet.get_node("%Suivant").pressed.emit()
	await photo("mystere")
	await pause(3.5)
	carnet.get_node("%Fin").pressed.emit()
	await create_timer(1.55).timeout
	await photo("fin")
	await pause(1.8)
	print("FIN ", jeu.session.journal)
	await terminer()


func terminer() -> void:
	jeu.queue_free()
	await process_frame
	if not film:
		# Même en fenêtre, le pilote virtuel libère les prises sur son propre fil.
		OS.delay_msec(180)
		for i in 12:
			await process_frame
	quit(1 if termine else 0)
