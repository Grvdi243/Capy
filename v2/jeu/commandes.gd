extends Control

signal deplacement(direction: Vector2)
signal rotation_camera(glissement: Vector2)
signal parler
signal reecouter
signal montrer(identifiant: String)

const RAYON := 54.0
var doigt_gauche := -1
var doigt_droit := -1
var origine := Vector2.ZERO
var levier := Vector2.ZERO
var panneau: Control
var glisser_souris := false


func suivre_dialogue(zone: Control) -> void:
	panneau = zone
	panneau.item_rect_changed.connect(queue_redraw)
	panneau.visibility_changed.connect(queue_redraw)


func sur_interface(point: Vector2) -> bool:
	for zone in [panneau, $Parler, $Reecouter]:
		if zone and zone.is_visible_in_tree() and zone.get_global_rect().has_point(point):
			return true
	return false


func preparer(scene: Dictionary, textes: Dictionary, interface: Dictionary) -> void:
	$Parler.text = interface.parler
	$Reecouter.text = interface.reecouter
	$Parler.pressed.connect(parler.emit)
	$Reecouter.pressed.connect(reecouter.emit)
	for i in scene.objets.size():
		var bouton: Button = $Objets.get_child(i)
		var identifiant: String = scene.objets[i]
		bouton.text = textes[identifiant].texte
		bouton.pressed.connect(montrer.emit.bind(identifiant))


func dialogue(actif: bool) -> void:
	relacher()
	$Objets.visible = actif
	$Parler.hide()
	$Reecouter.show()


func relacher() -> void:
	glisser_souris = false
	doigt_droit = -1
	doigt_gauche = -1
	levier = Vector2.ZERO
	deplacement.emit(levier)
	queue_redraw()


func _notification(quoi: int) -> void:
	if quoi == NOTIFICATION_APPLICATION_FOCUS_OUT:
		relacher()


func _draw() -> void:
	if $Objets.visible:
		return
	var centre := origine if doigt_gauche >= 0 else Vector2(112, size.y - 90)
	if doigt_gauche < 0 and panneau and panneau.is_visible_in_tree():
		centre.y = maxf(RAYON, panneau.global_position.y - global_position.y - RAYON - 12)
	draw_circle(centre, RAYON, Color(0.03, 0.07, 0.18, 0.45))
	draw_circle(centre, RAYON, Color(1, 1, 1, 0.78), false, 2.0, true)
	draw_circle(centre + levier * RAYON, 23, Color(0.88, 0.94, 1, 0.92), true, -1, true)


func _input(event: InputEvent) -> void:
	if not is_visible_in_tree():
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_E and $Parler.visible:
			parler.emit()
		if event.keycode == KEY_R and $Reecouter.visible:
			reecouter.emit()
	if $Objets.visible:
		return
	if event is InputEventScreenTouch:
		if not event.pressed or event.canceled:
			if event.index == doigt_gauche:
				doigt_gauche = -1
				levier = Vector2.ZERO
				deplacement.emit(levier)
				queue_redraw()
			if event.index == doigt_droit:
				doigt_droit = -1
		elif sur_interface(event.position):
			# Seul le départ du geste décide de son rôle. Un doigt déjà posé reste actif.
			return
		elif event.position.x < size.x * 0.5:
			if doigt_gauche < 0:
				doigt_gauche = event.index
				origine = event.position
				queue_redraw()
		elif doigt_droit < 0:
			doigt_droit = event.index
	elif event is InputEventScreenDrag:
		if event.index == doigt_gauche:
			levier = ((event.position - origine) / RAYON).limit_length()
			deplacement.emit(levier)
			queue_redraw()
		elif event.index == doigt_droit:
			rotation_camera.emit(event.relative)
	elif event is InputEventMouseButton and event.device != InputEvent.DEVICE_ID_EMULATION:
		if event.button_index == MOUSE_BUTTON_LEFT:
			glisser_souris = event.pressed and not event.canceled and not sur_interface(event.position)
	elif event is InputEventMouseMotion and event.device != InputEvent.DEVICE_ID_EMULATION:
		if glisser_souris and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
			rotation_camera.emit(event.relative)
