extends Node

# Les objets et les axes de prise de vue sont définis dans prologue.blend.
const Vapeur := preload("res://vapeur.tscn")

@onready var jeu := get_parent()
@onready var monde: Node3D = $"../Monde"
@onready var vue: Camera3D = $"../Vue"
@onready var joueur: CharacterBody3D = $"../Joueur"
@onready var ilario: Node3D = $"../Ilario"
@onready var lanterne: OmniLight3D = $"../Ilario/Lanterne"
@onready var bol: Node3D = $"../Monde/Bol"
@onready var assiette: Node3D = $"../Monde/Couvercle"
@onready var enveloppe: Node3D = $"../Monde/Enveloppe"
@onready var cloche: Node3D = $"../Monde/Cloche"
@onready var joug: Node3D = $"../Monde/Joug"
@onready var bras_cloche := cloche.position - joug.position
var hauteur_lampe: float


func preparer() -> void:
	var lampion: MeshInstance3D = monde.get_node("Lampion")
	lanterne.global_position = lampion.global_position
	hauteur_lampe = lanterne.position.y
	lampion.reparent(lanterne)
	var lumiere := StandardMaterial3D.new()
	lumiere.albedo_color = Color("ffc24b")
	lumiere.emission_enabled = true
	lumiere.emission = Color("ff9c21")
	lumiere.emission_energy_multiplier = 1.65
	for surface in [lampion, monde.get_node("FenetreA"), monde.get_node("FenetreB")]:
		surface.material_override = lumiere
	monde.get_node("Potage").add_child(Vapeur.instantiate())
	bol.add_child(Vapeur.instantiate())
	bol.get_node("Vapeur").emitting = false
	bol.hide()
	assiette.hide()
	monde.get_node("Rabat").reparent(enveloppe)
	if jeu.session.faits.has("sonne"):
		reveiller_village(false)


func gestes(id: String) -> void:
	lanterne.position.y = hauteur_lampe
	if id in ["pont.ilario.regarde_ciel", "pont.ilario.merveille"]:
		create_tween().tween_property(lanterne, "position:y", hauteur_lampe + 0.46, 0.45)

	var mange := id == "treille.merveille.mange"
	var reserve: bool = jeu.session.memoire.get("merveille.soupe") == "refuse"
	bol.visible = mange or reserve
	assiette.visible = reserve
	bol.get_node("Vapeur").emitting = mange
	joueur.pose = "tenir" if mange else "idle"
	if mange:
		# Main gauche du mannequin de test dans la pose de portage.
		var main: Vector3 = joueur.get_node("Modele").to_global(Vector3(-0.24, 1.45, -0.5))
		create_tween().set_trans(Tween.TRANS_SINE).tween_property(bol, "global_position", main, 0.58)
	elif id == "treille.merveille.plus_tard":
		var hauteur := assiette.position.y
		var poser := create_tween().set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		poser.tween_property(assiette, "position:y", hauteur, 0.46).from(hauteur + 0.65)


func ouvrir_porte(animer: bool) -> void:
	monde.get_node("Porte").hide()
	monde.get_node("Porte/StaticBody3D").collision_layer = 0
	for nom in ["Avis", "Ferme"]:
		var papier: Node3D = monde.get_node(nom)
		if not animer:
			papier.hide()
			continue
		var chute := create_tween().set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		var vitesse := 0.57 if nom == "Avis" else 0.4
		chute.tween_property(papier, "position:y", 0.03, vitesse)
		chute.parallel().tween_property(papier, "rotation:x", -PI * 0.5, vitesse)
		chute.tween_callback(papier.hide)


func cadrer(point: String, cible: Vector3) -> void:
	vue.position = jeu.point(point)
	vue.look_at(cible)
	vue.make_current()


func balancer(angle: float) -> void:
	# La cloche pivote autour de la poutre, à l'endroit où elle est suspendue.
	cloche.position = joug.position + bras_cloche.rotated(Vector3.BACK, angle)
	cloche.rotation.z = angle


func sonner() -> void:
	cadrer("sonnerie", cloche.position + Vector3.DOWN * 0.95)
	var battant := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	var debut := 0.0
	for bascule in [-0.8, 0.63, -0.46, 0.32, -0.23, 0.12, 0.0]:
		battant.tween_method(balancer, debut, bascule, 0.55)
		debut = bascule
	var corde: Node3D = monde.get_node("Corde")
	var tirer := create_tween().set_trans(Tween.TRANS_SINE)
	tirer.tween_property(corde, "position:y", -0.38, 0.23).as_relative()
	tirer.tween_property(corde, "position:y", 0.38, 0.52).as_relative()
	await get_tree().create_timer(1.35).timeout
	cadrer("contrechamp", jeu.point("village"))
	reveiller_village(true)
	await get_tree().create_timer(2.65).timeout
	var mouvement := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	mouvement.tween_method(panorama, 0.0, 1.0, 6.0)
	await mouvement.finished


func reveiller_village(animer: bool) -> void:
	for cote in ["A", "B"]:
		var volet: Node3D = monde.get_node("Volet" + cote)
		var voisin: Node3D = monde.get_node("Voisin" + cote)
		var fin := volet.position.x + (-2.12 if cote == "A" else 2.12)
		var balcon := voisin.position.z - 1.66
		if animer:
			var sortie := create_tween().set_trans(Tween.TRANS_SINE)
			sortie.tween_property(volet, "position:x", fin, 0.7).set_delay(0.35 if cote == "A" else 0.0)
			sortie.tween_property(voisin, "position:z", balcon, 0.64)
		else:
			volet.position.x = fin
			voisin.position.z = balcon

	var vols := [Vector3(10, 6, -12), Vector3(7, 5, -12), Vector3(-8, 7, -13), Vector3(-5, 6, -10)]
	for i in vols.size():
		var oiseau: Node3D = monde.get_node("Oiseau" + "ABCD"[i])
		if not animer:
			oiseau.hide()
			continue
		var vol := create_tween()
		vol.tween_property(oiseau, "position", vols[i], 2.25).as_relative().set_delay(i * 0.1)
		vol.tween_callback(oiseau.hide)
		var aile := create_tween().set_loops(5).set_trans(Tween.TRANS_SINE)
		aile.tween_property(oiseau, "rotation:x", -0.4, 0.24)
		aile.tween_property(oiseau, "rotation:x", 0.42, 0.21)


func panorama(fraction: float) -> void:
	vue.position = jeu.point("vue").lerp(jeu.point("panorama"), fraction)
	vue.look_at(jeu.point("horizon"))


func lire_lettre(id: String) -> void:
	enveloppe.visible = id == "beffroi.ines.enveloppe"
	if enveloppe.visible:
		cadrer("joug", enveloppe.position + Vector3.DOWN * 0.24)
	else:
		panorama(1.0)
		vue.make_current()


func escalier(arrive: bool) -> void:
	var palier: Vector3 = jeu.point("palier5")
	var haut: Vector3 = jeu.point("haut")
	cadrer("arrivee", haut + Vector3.UP)
	joueur.get_node("Modele").look_at(Vector3(haut.x, joueur.position.y, haut.z))
	var pas: AudioStreamPlayer = $"../Pas"
	var duree := pas.stream.get_length()
	var tremble := create_tween().set_loops(6)
	tremble.tween_property(lanterne, "position:y", hauteur_lampe - 0.14, duree / 12)
	tremble.tween_property(lanterne, "position:y", hauteur_lampe, duree / 12)
	ilario.position = palier if arrive else haut
	pas.play()
	await create_tween().tween_property(ilario, "position", haut if arrive else palier, duree).finished
	if arrive:
		joueur.get_node("Pivot/Bras/Camera").make_current()
	else:
		ilario.hide()


func asseoir(animer: bool) -> void:
	var rebord: Vector3 = jeu.point("assise")
	joueur.set_physics_process(false)
	joueur.position = rebord + Vector3(0, -0.43, -0.33)
	joueur.get_node("Modele").rotation.y = 0.0
	joueur.get_node("Modele/Sac").hide()
	cadrer("derniere_vue", rebord + Vector3(0.42, 0.64, 0))
	if animer:
		joueur.animations.play("asseoir")
		await joueur.animations.animation_finished
	joueur.animations.play("assis")
	if animer:
		await get_tree().create_timer(1.25).timeout
