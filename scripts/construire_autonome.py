"""Construit dist/qat-dashboard-autonome.html : tout le site (CSS, JS, données) dans un seul fichier."""
import json, os, re
racine = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
lire = lambda p: open(os.path.join(racine, p), encoding="utf-8").read()
html = lire("index.html")
donnees = {f: lire("data/" + f) for f in sorted(os.listdir(os.path.join(racine, "data"))) if f.endswith(".csv")}
donnees["monde-110m.json"] = json.loads(lire("data/monde-110m.json"))
sur = lambda t: t.replace("</script", "<\\/script")
import base64
def polices(css):
    def data(m):
        brut = open(os.path.join(racine, "assets", m.group(1)), "rb").read()
        return "url(data:font/woff2;base64," + base64.b64encode(brut).decode() + ")"
    return re.sub(r"url\((polices/[\w.-]+\.woff2)\)", data, css)
html = html.replace('<link rel="stylesheet" href="assets/style.css">', "<style>\n" + polices(lire("assets/style.css")) + "\n</style>")

def remplacer(m):
    nom = m.group(1)
    bloc = "<script>\n" + sur(lire("assets/" + nom)) + "\n</script>"
    if nom == "topojson-client.min.js":
        bloc += "\n<script>window.QAT_DONNEES = " + sur(json.dumps(donnees, ensure_ascii=False)) + ";</script>"
    return bloc

html, n = re.subn(r'<script src="assets/([\w.-]+\.js)"></script>', remplacer, html)
assert 'src="assets/' not in html and n >= 7, n
os.makedirs(os.path.join(racine, "dist"), exist_ok=True)
open(os.path.join(racine, "dist", "qat-dashboard-autonome.html"), "w", encoding="utf-8").write(html)
print("ok", n, "scripts,", len(html), "caractères")
