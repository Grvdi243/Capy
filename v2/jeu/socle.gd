extends Node3D

const Partie := preload("res://partie.gd")
const Zone := preload("res://zone.tscn")
const LANGUE := "es"
const LANGUE_JOUEUR := "fr"

var session: Partie
var textes: Dictionary
var fr: Dictionary
var ui: Dictionary
var zones := {}
var cible := ""
var pret := false
var fichier := "user://socle.json"
var delai := 0.0
var angle_avant := 0.0


func _ready() -> void:
	var pont := lire("res://pont.json")
	var choix := {}
	for objet in pont.objets:
		choix[objet] = pont.accord if objet == pont.solution else pont.reprise
	var question := {"choix": choix, "solution": pont.solution}
	var regles := {pont.demande: question, pont.reprise: question, pont.accord: {"suite": "@ouvert"}}
	initialiser("essai", regles)
	$Ilario.global_position = point("ilario")
	ajouter_zone("ilario")
	$Parole.preparer(textes, fr, "", LANGUE)
	if session.faits.has("ouvert"):
		ouvrir_pont()
	reprendre()


func lire(chemin: String) -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(chemin))


func initialiser(contenu: String, regles: Dictionary) -> void:
	textes = lire("res://contenu/%s/%s.json" % [LANGUE, contenu])
	fr = lire("res://contenu/%s/%s/%s.json" % [LANGUE, LANGUE_JOUEUR, contenu])
	ui = lire("res://contenu/%s/%s/essai.json" % [LANGUE, LANGUE_JOUEUR]).interface
	session = Partie.new(regles, fichier)
	$Joueur.depart = point("depart")
	$Joueur.global_position = $Joueur.depart
	$Commandes.suivre_dialogue($Parole/Panneau)
	$Commandes/Parler.pressed.connect(interagir)
	$Commandes.parler.connect(interagir)
	$Commandes.deplacement.connect(func(direction: Vector2): $Joueur.direction_tactile = direction)
	$Commandes.rotation_camera.connect($Joueur.tourner)
	$Commandes/Mesure.demarrer(ui)
	$Parole.fermer()
	$Parole.choisi.connect(continuer)
	$Parole.suite.connect(continuer)
	$Parole.aide.connect(aider)
	if OS.has_feature("web"):
		$Soleil.light_energy = 0.37
		$Jour.environment.ambient_light_energy = 0.38


func reprendre() -> void:
	session.noter_ouverture()
	angle_avant = session.angle
	if session.position != Vector3.ZERO:
		$Joueur.global_position = session.position
		$Joueur/Pivot.rotation.y = session.angle
	pret = true
	afficher()


func point(nom: String) -> Vector3:
	return $Monde.get_node("pt-" + nom).global_position


func ajouter_zone(nom: String, rayon := 2.45) -> void:
	var zone := Zone.instantiate()
	var forme: CollisionShape3D = zone.get_node("Portee")
	forme.shape = forme.shape.duplicate()
	forme.shape.radius = rayon
	add_child(zone)
	zone.global_position = point(nom)
	zones[nom] = zone


func action(nom: String) -> String:
	return "" if session.faits.has("ouvert") or nom != "ilario" else ui.parler


func mettre_a_jour_cible() -> void:
	cible = ""
	var distance := INF
	for nom in zones:
		var zone: Area3D = zones[nom]
		if not zone.overlaps_body($Joueur):
			continue
		var d := zone.global_position.distance_to($Joueur.global_position)
		if d < distance and not action(nom).is_empty():
			cible = nom
			distance = d
	$Commandes/Parler.visible = cible != ""
	if cible != "":
		$Commandes/Parler.text = action(cible)


func interagir() -> void:
	if cible == "ilario" and not $Joueur.en_dialogue:
		angle_avant = $Joueur/Pivot.rotation.y
		session.entrer("pont", lire("res://pont.json").demande)
		afficher()


func aider(id: String, niveau: int) -> void:
	session.noter_aide(id, niveau)
	enregistrer()


func continuer(choix: String = "") -> void:
	session.avancer(choix)
	afficher()


func afficher() -> void:
	var pont := lire("res://pont.json")
	if session.actuel == "@ouvert":
		ouvrir_pont()
		session.actuel = ""
	if session.actuel == pont.reprise:
		$Ilario/Geste.look_at($Joueur/Modele/Sac.global_position)
		$Ilario/Geste.show()
	elif session.actuel == pont.accord:
		ouvrir_pont()
	if session.actuel != "":
		cadrer_personne($Ilario)
	presenter()
	if session.actuel == pont.reprise:
		$Parole.jouer_lent()


func presenter(en_passant := false) -> void:
	# Le joystick reste actif pendant la conversation entendue en passant sous le balcon.
	if not en_passant:
		$Commandes.relacher()
	$Joueur.en_dialogue = not en_passant and not session.actuel.is_empty()
	$Commandes.visible = not $Joueur.en_dialogue
	$Parole.fermer()
	if not session.actuel.is_empty():
		var ligne := session.noeud()
		if fr.get("narration", {}).has(session.actuel):
			$Parole.raconter(fr.narration[session.actuel])
		else:
			$Parole.afficher(session.actuel, ligne.get("choix", {}).keys(), ligne.get("ecrit", false))
			if ligne.has("suite") and ligne.has("choix"):
				$Parole.autoriser_suite()
	else:
		mettre_a_jour_cible()
	enregistrer()


func cadrer_personne(personne: Node3D) -> void:
	var axe: Vector3 = personne.global_position - $Joueur.global_position
	var angle := atan2(-axe.x, -axe.z)
	$Joueur/Modele.rotation.y = angle
	$Joueur/Pivot.position = Vector3(0.94, 1.34, 0).rotated(Vector3.UP, angle + 1.03)
	$Joueur/Pivot.rotation.y = angle + 1.03
	$Joueur/Pivot/Bras.rotation.x = -0.22


func ouvrir_pont() -> void:
	session.faits.ouvert = true
	$Monde/Barriere.hide()
	$Monde/Barriere/StaticBody3D.collision_layer = 0
	$Ilario/Geste.hide()
	$Ilario.global_position = point("retrait")
	$Joueur/Pivot.rotation.y = 0.0


func enregistrer() -> void:
	if not pret:
		return
	# Pendant une montée guidée, le dernier contact au sol n’est plus fiable.
	if $Joueur.is_physics_processing() and ($Joueur.is_on_floor() or session.position == Vector3.ZERO):
		session.position = $Joueur.global_position
		session.angle = angle_avant if $Joueur.en_dialogue else $Joueur/Pivot.rotation.y
	if not session.sauvegarder():
		push_warning("La sauvegarde locale est indisponible.")


func _notification(quoi: int) -> void:
	if pret and quoi in [NOTIFICATION_APPLICATION_RESUMED, NOTIFICATION_APPLICATION_FOCUS_IN]:
		if session.noter_ouverture():
			enregistrer()
	if quoi in [NOTIFICATION_WM_CLOSE_REQUEST, NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT]:
		enregistrer()


func _physics_process(delta: float) -> void:
	if not pret or $Joueur.en_dialogue:
		return
	mettre_a_jour_cible()
	delai += delta
	if delai >= 1.0:
		delai = 0.0
		if $Joueur.global_position.distance_to(session.position) > 0.1:
			enregistrer()


func _process(_delta: float) -> void:
	if pret:
		$Commandes/Mesure.compter($Joueur.animations.current_animation == "walk")
