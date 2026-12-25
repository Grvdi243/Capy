# Contrôle de la page de connexion sous WebKit, le moteur de Safari (Chrome cache certains défauts) :
# à chaque étape et chaque taille, rien ne passe sous la vague, rien ne dépasse, rien ne défile.
#   python tools/connexion_check.py [dossier des captures]   (npm run dev lancé ; python -m playwright install webkit)
import sys
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

out = sys.argv[1] if len(sys.argv) > 1 else None
SIZES = [(402, 874), (390, 664), (375, 667), (320, 664), (768, 1024), (844, 390), (1366, 768)]
MESURE = """() => {
  const r = q => document.querySelector(q).getBoundingClientRect(), m = document.querySelector('main')
  const image = r('[class*=authStage]'), form = r('[class*=authForm]')
  const cote = form.left >= image.right - 1   // deux colonnes : le formulaire est à droite de l'image
  return { sous: cote ? 0 : Math.round(image.bottom - form.top), bas: Math.round(form.bottom - innerHeight),
           defile: m.scrollHeight - m.clientHeight, large: m.scrollWidth - m.clientWidth }
}"""
bad = 0
with sync_playwright() as p:
    b = p.webkit.launch()
    page = b.new_page(viewport={"width": 402, "height": 874}, locale="fr-FR")
    page.goto("http://127.0.0.1:5173/Capy/", wait_until="commit")
    page.locator("input[type=email]").wait_for(timeout=45000)

    def check(step):
        global bad
        for w, h in SIZES:
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(500)
            m = page.evaluate(MESURE)
            ok = m["sous"] <= 0 and m["bas"] <= 0 and m["defile"] <= 0 and m["large"] <= 0
            bad += not ok
            print("ok   " if ok else "ERREUR", step, f"{w}x{h}", "" if ok else m)
            if out:
                page.screenshot(path=f"{out}/{step}-{w}x{h}.png")

    check("connexion")
    page.get_by_text("Mot de passe oublié").click(); page.wait_for_timeout(700); check("oubli")
    page.get_by_text("Retour").click(); page.wait_for_timeout(700)
    page.get_by_text("Inscription").click(); page.wait_for_timeout(700); check("prenom")
    page.locator("input").fill("Test"); page.locator("button[type=submit]").click(); page.wait_for_timeout(700); check("langue")
    page.get_by_role("radio").first.click(); page.wait_for_timeout(1000); check("compte")
    b.close()
sys.exit(f"{bad} défaut(s)" if bad else 0)
