#!/usr/bin/env python3
"""Prépare une version : python3 outils/publier.py <dossier du jeu> <numéro> "<nouveautés>"

1. copie le jeu dans jeu/, adapté à l'application (polices intégrées, lien appli.js)
2. premier commit : les fichiers ; second commit : maj/version.json, qui pointe sur le premier
Il reste à pousser : git push origin trident. Les téléphones voient la mise à jour quelques minutes après.
"""
import hashlib, json, pathlib, re, shutil, subprocess, sys
R = pathlib.Path(__file__).resolve().parent.parent
src, num, notes = pathlib.Path(sys.argv[1]).resolve(), int(sys.argv[2]), sys.argv[3]
fiche = R / 'maj/version.json'
if fiche.exists() and json.loads(fiche.read_text())['version'] >= num: sys.exit('Le numéro doit augmenter.')
def git(*a): return subprocess.run(['git', '-C', str(R), *a], check=True, capture_output=True, text=True).stdout.strip()
J = R / 'jeu'
shutil.rmtree(J, ignore_errors=True)
shutil.copytree(src, J, ignore=shutil.ignore_patterns('apercu.jpg', '.*', '__pycache__'))
shutil.copytree(R / 'polices', J / 'polices')
shutil.copy(R / 'appli.js', J / 'appli.js')
p = J / 'index.html'; h = p.read_text()
h, n = re.subn(r'<link rel="preconnect" href="https://fonts\.googleapis\.com"><link href="https://fonts\.googleapis\.com[^>]*>', '<link href="polices/polices.css" rel="stylesheet">', h); assert n == 1
h = re.sub(r'<claude-share>\s*</claude-share>', '', h).replace('<link rel="artifact-thumbnail" href="apercu.jpg">', '')
assert h.count('</body>') == 1
p.write_text(h.replace('</body>', '<script src="appli.js"></script>\n</body>'))
appli = int(re.search(r'versionCode (\d+)', (R / 'app/build.gradle').read_text())[1])
git('add', '-A'); git('commit', '-m', f'Jeu, version {num}'); c = git('rev-parse', 'HEAD')
l = {str(f.relative_to(J)): [hashlib.sha256(f.read_bytes()).hexdigest(), f.stat().st_size] for f in sorted(J.rglob('*')) if f.is_file()}
fiche.write_text(json.dumps({'version': num, 'appli': appli, 'commit': c, 'notes': notes, 'fichiers': l}, ensure_ascii=False, indent=0) + '\n')
git('add', '-A'); git('commit', '-m', f'Publie la version {num}')
print('version', num, 'prête,', len(l), 'fichiers,', sum(v[1] for v in l.values()) // 1000, 'ko')
