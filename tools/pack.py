#!/usr/bin/env python3
"""Builds one ZIP of the game: a SCORM 1.2 package that is also a plain web folder (index.html at the top).
   python3 tools/pack.py OUT.zip [extra files for the docs folder...]"""
import hashlib, os, re, sys, zipfile
from xml.sax.saxutils import escape
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEEP = ['index.html', 'accessibility.html', 'nav.html', 'style.css', 'CREDITS.md', 'radio', 'js', 'assets', 'fonts', 'vendor']
NAME, TITLE = 'city-edge', 'עיר על הקצה'
def files():
    for k in KEEP:
        p = os.path.join(ROOT, k)
        if os.path.isfile(p): yield k
        else:
            for d, ds, fs in os.walk(p):
                ds.sort()
                for f in sorted(fs): yield os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/')
def load(f):
    b = open(os.path.join(ROOT, f), 'rb').read()
    if f.endswith(('.js', '.html', '.css')):
        t = b.decode('utf-8'); t = re.sub(r'(\.(?:js|css|webp|jpg))\?v=[0-9a-z]+', r'\1', t)  # version marks are only for the public site
        if f == 'index.html': t = re.sub(r'<link rel="canonical"[^>]*>\n|<meta property="og:[^>]*>\n?|<meta name="twitter:[^>]*>\n?', '', t)  # addresses of the public site
        b = t.encode('utf-8')
    return b
def manifest(names):
    ver = hashlib.sha1(''.join(names).encode()).hexdigest()[:6]
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="{NAME}-{ver}" version="1.2" xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata>
  <organizations default="org"><organization identifier="org"><title>{escape(TITLE)}</title><item identifier="item" identifierref="game" isvisible="true"><title>{escape(TITLE)}</title></item></organization></organizations>
  <resources><resource identifier="game" type="webcontent" adlcp:scormtype="sco" href="index.html">
{chr(10).join(f'    <file href="{escape(n)}"/>' for n in names)}
  </resource></resources>
</manifest>
'''.encode('utf-8')
def main(out, extra):
    names = list(files()); items = [('imsmanifest.xml', manifest([n.replace('CREDITS.md', 'CREDITS.txt') for n in names] + ['docs/' + os.path.basename(e) for e in extra]))] + [(n.replace('CREDITS.md', 'CREDITS.txt'), load(n)) for n in names] + [('docs/' + os.path.basename(e), open(e, 'rb').read()) for e in extra]
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for n, b in items:
            i = zipfile.ZipInfo(n, (2026, 12, 29, 12, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16; z.writestr(i, b)
    print(out, len(items), 'files', os.path.getsize(out), 'bytes')
if __name__ == '__main__': main(sys.argv[1], sys.argv[2:])
