# Se connecter à l'app locale avec un compte de test de Claude (tools/test_accounts.mjs) et prendre
# une capture au format iPhone, pour vérifier un changement à l'écran.
#   python tools/app_shot.py [--as a|b|c] [--menu] [--wait 3] [--out capture.png] [--url http://127.0.0.1:5173/Capy/]
# Le serveur local doit tourner (npm run dev). Demande Playwright pour Python (pip install playwright).
import argparse, pathlib, re, sys
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
env = {}
for line in (root / ".env").read_text(encoding="utf-8").splitlines():
    if "=" in line and not line.lstrip().startswith("#"):
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip()

ap = argparse.ArgumentParser()
ap.add_argument("--as", dest="who", choices=["a", "b", "c"], default="a")
ap.add_argument("--menu", action="store_true", help="ouvrir le menu latéral avant la capture")
ap.add_argument("--wait", type=float, default=3, help="secondes d'attente avant la capture")
ap.add_argument("--out", default="capture.png")
ap.add_argument("--theme", choices=["carnet", "rose", "argile"], help="thème de couleur (localStorage.theme)")
ap.add_argument("--url", default="http://127.0.0.1:5173/Capy/")
a = ap.parse_args()

email = env.get(f"CAPY_TEST_{a.who.upper()}_EMAIL")
password = env.get("CAPY_TEST_PASSWORD")
if not email or not password:
    sys.exit("Pas de compte de test dans .env : lancer d'abord node tools/test_accounts.mjs")

MENU = re.compile(r"^Men[uú]$")  # « Menú » : l'interface est en espagnol pour qui apprend le lingala (compte B)

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    context = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", permissions=["notifications"])
    if a.theme:
        context.add_init_script(f"localStorage.setItem('theme', '{a.theme}')")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(a.url)
    page.locator('input[type="email"]').fill(email)
    page.locator('input[type="password"]').fill(password)
    page.locator('button[type="submit"]').click()
    page.get_by_role("button", name=MENU).wait_for(timeout=20000)  # connecté : la barre du haut a le menu
    page.wait_for_timeout(1500)
    # Une fiche ouverte d'elle-même (nom de l'animal, « Pendant ton absence »…) : on la ferme
    for _ in range(3):
        backdrop = page.locator('[class*="_backdrop_"]')
        if not backdrop.count():
            break
        backdrop.first.click(position={"x": 20, "y": 20})
        page.wait_for_timeout(600)
    if a.menu:
        page.get_by_role("button", name=MENU).click()
    page.wait_for_timeout(a.wait * 1000)
    page.screenshot(path=a.out)
    browser.close()
print(f"capture : {a.out}")
for e in errors:
    print("erreur de la page :", e)
