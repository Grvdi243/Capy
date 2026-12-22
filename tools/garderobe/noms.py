"""Ce qui se porte, dans l'ordre des planches : TENUES[look][rubrique] = noms de fichiers."""
TENUES = {k: {"vetements": v.split(), "bijoux": b.split()} for k, v, b in (
 ("chat-blanc", "beret cape tutu gilet foulard", "collier-perles diademe bracelet-breloques broche-camelia boucles-rubis"),
 ("chat-gris", "feutre impermeable noeud-papillon gilet-tweed pull-raye", "montre chaine medaille anneau-queue broche-plume"),
 ("renard-vanille", "chapeau-paille robe chale couronne-fleurs bottes", "goutte-ambre medaillon bracelet-tresse barrette-abeille boucles-feuilles"),
 ("renard-roux", "bandana doudoune chapeau-aventurier sac-a-dos echarpe", "boussole croc bracelet-cuir anneau-oreille medaille-montagne"),
 ("alpaga-beige", "poncho chullo montecristi couverture jambieres", "pompons-oreilles collier-otavalo bracelet-soleil epingle-soleil chaine-front"),
 ("alpaga-noir", "cape-etoilee melon pull-col veste-brodee echarpe-franges", "croissant chaine-etoile boucle-etoile bracelet-onyx broche-constellation"),
 ("lemur-cendre", "turban boubou jupe-raphia lunettes-coeur etole", "creoles collier-couleurs spirale-queue manchettes diademe-hibiscus"),
 ("lemur-roux", "casquette sweat blouson casque-audio bob", "grosse-chaine note perles-bois clou-oreille anneau-queue"),
 ("cygne", "tutu-plumes cape-lilas chaussons cache-coeur bonnet-bain", "couronne perles-eau anneau-patte broche-libellule peigne"),
 ("caneton", "cire bonnet-marin mariniere bottes-corail foulard-marin", "pendentif-ancre collier-coquillages bracelet-marin medaille-gouvernail anneau-pirate"))}
