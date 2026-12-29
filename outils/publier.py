#!/usr/bin/env python3
"""Prépare une nouvelle version du jeu : met à jour mise-a-jour.json d'après le dossier jeu/.

Usage : python3 outils/publier.py 1.3
Les applications installées téléchargent cette version dès que main est poussée sur GitHub.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

racine = Path(__file__).resolve().parent.parent
liste = racine / 'mise-a-jour.json'
jeu = racine / 'jeu'
if len(sys.argv) != 2:
    sys.exit(__doc__)
if not re.search(r'<link href="https://fonts\.googleapis\.com[^>]*>', (jeu / 'index.html').read_text('utf-8')):
    sys.exit('Lien des polices introuvable dans jeu/index.html : voir MainActivity.page()')

ancien = json.loads(liste.read_text('utf-8')) if liste.exists() else {'version': 0, 'application': 4, 'fichiers': {}}
fichiers = {p.relative_to(jeu).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(jeu.rglob('*')) if p.is_file()}
if fichiers == ancien['fichiers']:
    sys.exit('Aucun fichier du jeu n\'a changé.')
# « application » : à augmenter à la main si le jeu a besoin d'une application plus récente.
liste.write_text(json.dumps({'version': ancien['version'] + 1, 'nom': sys.argv[1],
                             'application': ancien['application'], 'fichiers': fichiers},
                            indent=1, ensure_ascii=False) + '\n', 'utf-8')
print('Version', ancien['version'] + 1, 'prête :', sum(fichiers[f] != ancien['fichiers'].get(f) for f in fichiers), 'fichiers modifiés')
