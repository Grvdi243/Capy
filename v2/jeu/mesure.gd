extends Label

var interface: Dictionary
var chargement := ""
var marche := ""
var debut := 0
var images := 0
var debut_marche := 0
var images_marche := 0
var minimum := 0.0
var temps_total := 0
var images_total := 0


func demarrer(libelles: Dictionary) -> void:
	interface = libelles
	await RenderingServer.frame_post_draw
	if OS.has_feature("web"):
		var secondes: float = JavaScriptBridge.eval("performance.now() / 1000")
		chargement = interface.chargement % secondes
	debut = Time.get_ticks_msec()


func compter(en_marche: bool) -> void:
	if debut == 0:
		return
	# Mesurer le temps réel, même si le moteur plafonne le delta d'une image lente.
	var maintenant := Time.get_ticks_msec()
	if not en_marche:
		debut_marche = 0
	elif debut_marche == 0:
		debut_marche = maintenant
		images_marche = 0
	else:
		images_marche += 1
		var duree := maintenant - debut_marche
		if duree >= 1000:
			var debit := images_marche * 1000.0 / duree
			temps_total += duree
			images_total += images_marche
			minimum = minf(minimum, debit) if minimum > 0 else debit
			marche = interface.marche % [images_total * 1000.0 / temps_total, minimum]
			debut_marche = maintenant
			images_marche = 0
	images += 1
	if maintenant - debut >= 1000:
		text = interface.mesure % roundi(images * 1000.0 / (maintenant - debut)) + chargement + marche
		debut = maintenant
		images = 0
