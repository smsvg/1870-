#!/usr/bin/env python3
"""Signe un APK (schéma v2) : signer.py brut.apk sortie.apk cle.pem   (clé privée et certificat dans le même fichier)"""
import hashlib, struct, sys
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization as s
from cryptography.hazmat.primitives.asymmetric import padding
src, dst, pem = sys.argv[1:4]
b = open(src, 'rb').read(); k = open(pem, 'rb').read()
cle = s.load_pem_private_key(k, None); cert = x509.load_pem_x509_certificate(k)
fin = b.rfind(b'PK\5\6'); assert fin >= 0 and len(b) - fin == 22 + struct.unpack('<H', b[fin+20:fin+22])[0]
rep = struct.unpack('<I', b[fin+16:fin+20])[0]; assert b[rep-16:rep] != b'APK Sig Block 42', 'déjà signé'
corps, central, eocd = b[:rep], b[rep:fin], b[fin:]
corps += b'\0' * (-len(corps) % 4096)
eo = lambda pos: eocd[:16] + struct.pack('<I', pos) + eocd[20:]
L = lambda x: struct.pack('<I', len(x)) + x
m = [p[i:i+(1 << 20)] for p in (corps, central, eo(len(corps))) for i in range(0, len(p), 1 << 20)]
som = hashlib.sha256(b'\x5a' + struct.pack('<I', len(m)) + b''.join(hashlib.sha256(b'\xa5' + L(x)).digest() for x in m)).digest()
ALG = struct.pack('<I', 0x0103)  # RSA PKCS#1 v1.5 avec SHA-256
donnees = L(L(ALG + L(som))) + L(L(cert.public_bytes(s.Encoding.DER))) + L(b'')
sig = cle.sign(donnees, padding.PKCS1v15(), hashes.SHA256())
pub = cle.public_key().public_bytes(s.Encoding.DER, s.PublicFormat.SubjectPublicKeyInfo)
v2 = L(L(L(donnees) + L(L(ALG + L(sig))) + L(pub)))
paire = lambda i, v: struct.pack('<QI', len(v) + 4, i) + v
P = paire(0x7109871a, v2)
reste = -(len(P) + 32) % 4096
if reste and reste < 12: reste += 4096
if reste: P += paire(0x42726577, b'\0' * (reste - 12))
n = len(P) + 24; bloc = struct.pack('<Q', n) + P + struct.pack('<Q', n) + b'APK Sig Block 42'
open(dst, 'wb').write(corps + bloc + central + eo(len(corps) + len(bloc)))
print('signé', dst, len(corps + bloc + central + eocd) // 1000, 'ko, certificat', cert.fingerprint(hashes.SHA256()).hex())
