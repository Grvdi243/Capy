# polices.css (polices de la page, incluses dans le fichier) + actuelles, depuis fichiers/ et node_modules
import base64, json, pathlib
I = pathlib.Path(__file__).resolve().parent; M = I.parent.parent / "node_modules"
D = json.loads((I / "duos.json").read_text(encoding="utf-8"))
def face(nom, f, g, r=100):
    return f"@font-face{{font-family:'{nom}';font-weight:{g};size-adjust:{r}%;font-display:block;src:url(data:font/woff2;base64,{base64.b64encode(f.read_bytes()).decode()}) format('woff2')}}\n"
t = face("T actuel", M / "@fontsource/young-serif/files/young-serif-latin-400-normal.woff2", "100 900")
t += face("X actuel", M / "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2", "200 800")
t += face("Main", M / "@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2", "400 700")
for d in D[1:]:
    t += face("T " + d["id"], I / "fichiers" / f"{d['t']}-latin.woff2", "100 900", d["r"])
    t += face("X " + d["id"], I / "fichiers" / f"{d['x']}-var-latin.woff2", {"gabarito": "400 900", "figtree": "300 900", "reddit-sans": "200 900"}.get(d["x"], "200 900"))
(I / "polices.css").write_text(t, encoding="utf-8"); print(len(t) // 1024, "Ko")
