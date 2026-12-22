# Envoyer un email de Capy (dossier de design/emails/) depuis le Gmail de l'app (SMTP_USER / SMTP_PASS de .env).
#   python tools/envoyer_email.py --images               refait les écrans dessinés (ecrans.html → images/)
#   python tools/envoyer_email.py --apercu apercu.png    capture de l'email, sans rien envoyer
#   python tools/envoyer_email.py --test moi@exemple.fr  un seul envoi, à cette adresse
#   python tools/envoyer_email.py --tous                 montre la liste (adresses masquées), n'envoie rien
#   python tools/envoyer_email.py --tous --oui           envoie à tous les comptes (demander à Glady avant)
# Chacun reçoit son propre email : personne ne voit l'adresse des autres. Les comptes de test (@example.com) sont
# écartés, et qui l'a déjà reçu ne le reçoit pas deux fois (envoyes.local : empreintes seulement, hors git).
# Les images voyagent dans l'email (cid:) : rien à mettre en ligne avant.
import argparse, hashlib, json, pathlib, re, smtplib, subprocess, sys, tempfile, time
from email.message import EmailMessage
from email.utils import formataddr, formatdate, make_msgid

for flux in (sys.stdout, sys.stderr):
    flux.reconfigure(encoding="utf-8")
RACINE = pathlib.Path(__file__).resolve().parent.parent
PROJET = "mevnzobjecijiajkbjny"

ap = argparse.ArgumentParser()
ap.add_argument("--email", default="nouvelle-version", help="dossier de design/emails/")
ap.add_argument("--images", action="store_true")
ap.add_argument("--apercu")
ap.add_argument("--largeur", type=int, default=390)
ap.add_argument("--test")
ap.add_argument("--tous", action="store_true")
ap.add_argument("--oui", action="store_true")
a = ap.parse_args()
dossier = RACINE / "design/emails" / a.email
IMG = re.compile(r'src="images/([\w.-]+)"')


def env():
    lignes = (RACINE / ".env").read_text(encoding="utf-8").splitlines()
    return {k.strip(): v.strip() for k, v in (l.split("=", 1) for l in lignes if "=" in l and not l.lstrip().startswith("#"))}


def capturer(travail):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        nav = p.chromium.launch()
        travail(nav)
        nav.close()


def message(de, a_qui):
    html = re.sub(r"<!--.*?-->", "", (dossier / "email.html").read_text(encoding="utf-8"), flags=re.S).strip()
    m = EmailMessage()
    m["Subject"] = re.search(r"<title>(.*?)</title>", html).group(1)
    m["From"] = formataddr(("Capy", de))
    m["To"] = a_qui
    m["Date"] = formatdate(localtime=True)
    m["Message-ID"] = make_msgid(domain=de.split("@")[1])
    m.set_content((dossier / "email.txt").read_text(encoding="utf-8"))
    noms = dict.fromkeys(IMG.findall(html))
    m.add_alternative(IMG.sub(r'src="cid:\1@capy"', html), subtype="html")
    for nom in noms:
        m.get_payload()[1].add_related((dossier / "images" / nom).read_bytes(), "image", "png" if nom.endswith("png") else "jpeg",
                                       cid=f"<{nom}@capy>", filename=nom, disposition="inline")
    return m


def destinataires():
    sql = "select email from auth.users where email is not null and email not ilike '%@example.com' and deleted_at is null order by created_at;"
    with tempfile.TemporaryDirectory() as t:
        f = pathlib.Path(t) / "q.sql"
        f.write_text(sql, encoding="utf-8")
        r = subprocess.run(f'npx supabase db query --remote={PROJET} --read-only -f "{f}" -o json', shell=True, cwd=RACINE,
                           capture_output=True, text=True, encoding="utf-8", timeout=120)
    if r.returncode:
        sys.exit("Base injoignable : " + (r.stderr or r.stdout)[-400:])
    return [l["email"] for l in json.loads(r.stdout[r.stdout.index("{"):])["rows"]]


empreinte = lambda x: hashlib.sha256(x.lower().encode()).hexdigest()
masque = lambda x: x[:3] + "…@" + x.split("@")[1]

if a.images:
    def ecrans(nav):
        page = nav.new_page(viewport={"width": 560, "height": 900}, device_scale_factor=2)
        page.goto((dossier / "ecrans.html").as_uri())
        page.wait_for_timeout(500)
        for f in page.query_selector_all("figure"):
            nom = f.get_attribute("id")
            if nom == "heros":  # transparent sous la vague : reste juste même si la messagerie passe en sombre
                f.screenshot(path=str(dossier / "images" / "heros.png"), omit_background=True)
            else:
                f.screenshot(path=str(dossier / "images" / f"{nom}.jpg"), type="jpeg", quality=88)
    capturer(ecrans)
if a.apercu:
    def voir(nav):
        page = nav.new_page(viewport={"width": a.largeur, "height": 844}, device_scale_factor=1.5)
        page.goto((dossier / "email.html").as_uri())
        page.screenshot(path=a.apercu, full_page=True)
    capturer(voir)
if a.test or a.tous:
    e = env()
    journal = dossier / "envoyes.local"
    deja = set(journal.read_text().split()) if journal.exists() else set()
    liste = [a.test] if a.test else [d for d in destinataires() if empreinte(d) not in deja]
    print(f"{len(liste)} destinataire(s) : " + ", ".join(map(masque, liste)))
    if a.tous and not a.oui:
        sys.exit("Rien d'envoyé (ajouter --oui).")
    with smtplib.SMTP_SSL(e.get("SMTP_HOST") or "smtp.gmail.com", 465, timeout=30) as s:
        s.login(e["SMTP_USER"], re.sub(r"\s", "", e["SMTP_PASS"]))
        for d in liste:
            refus = s.send_message(message(e["SMTP_USER"], d))
            print("envoyé :" if not refus else "REFUSÉ :", masque(d))
            if a.tous and not refus:
                with journal.open("a") as j:
                    j.write(empreinte(d) + "\n")
                time.sleep(2)
