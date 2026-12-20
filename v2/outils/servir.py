"""Servir exclusivement le jeu exporté sur l’interface choisie, sans journal."""
import argparse
import gzip
import ipaddress
import secrets
import threading
from voix_web import preparer
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

dossier = Path(__file__).resolve().parents[1] / "jeu/export"
types = {
    "index.html": "text/html; charset=utf-8",
    "index.js": "text/javascript",
    "index.audio.worklet.js": "text/javascript",
    "index.audio.position.worklet.js": "text/javascript",
    "index.pck": "application/octet-stream",
    "index.wasm": "application/wasm",
    "index.png": "image/png",
}


class Essai(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        chemin = urlsplit(self.path).path
        if not self.server.autoriser(chemin, self.client_address[0], self.headers):
            self.send_error(404)
            return
        nom = chemin.removeprefix(self.server.prefixe) or "index.html"
        if nom not in types:
            self.send_error(404)
            return
        brut, compresse = self.server.fichiers[nom]
        utiliser_gzip = "gzip" in self.headers.get("Accept-Encoding", "") and len(compresse) < len(brut)
        contenu = compresse if utiliser_gzip else brut
        self.send_response(200)
        self.send_header("Content-Type", types[nom])
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Vary", "Accept-Encoding")
        if utiliser_gzip:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(contenu)))
        self.end_headers()
        if self.command == "GET":
            self.wfile.write(contenu)

    do_HEAD = do_GET


class Serveur(ThreadingHTTPServer):
    telephone = None
    verrou = threading.Lock()

    def verify_request(self, request, client_address):
        return ipaddress.ip_address(client_address[0]) in self.reseau

    def autoriser(self, chemin, adresse, entetes):
        if not chemin.startswith(self.prefixe):
            return False
        if self.prefixe == "/":
            return True  # Boucle locale uniquement.
        if "iPhone" not in entetes.get("User-Agent", ""):
            return False
        # Le lien privé ouvre une seule session, liée à l'adresse du premier iPhone.
        with self.verrou:
            if self.telephone is None and chemin == self.prefixe:
                self.telephone = adresse
            return self.telephone == adresse


if __name__ == "__main__":
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument("adresse", help="Adresse IPv4 du PC avec préfixe réseau, par exemple 192.168.1.5/24")
    options.add_argument("--port", type=int, default=8048)
    args = options.parse_args()
    interface = ipaddress.IPv4Interface(args.adresse)
    if not interface.network.is_private or interface.ip.is_unspecified:
        options.error("Utiliser une adresse privée du PC.")
    with Serveur((str(interface.ip), args.port), Essai) as serveur:
        for nom in preparer():
            types[nom] = "application/json"
        serveur.reseau = interface.network
        serveur.prefixe = "/" if interface.ip.is_loopback else f"/{secrets.token_urlsafe(24)}/"
        serveur.fichiers = {}
        for nom in types:
            donnees = (dossier / nom).read_bytes()
            serveur.fichiers[nom] = donnees, gzip.compress(donnees, compresslevel=6)
        total = sum(min(len(a), len(b)) for nom, (a, b) in serveur.fichiers.items() if nom.startswith("index."))
        print(f"http://{interface.ip}:{args.port}{serveur.prefixe}    {total:,} octets au maximum avec gzip", flush=True)
        expiration = threading.Timer(24 * 3600, serveur.shutdown)
        expiration.daemon = True
        expiration.start()
        serveur.serve_forever()
