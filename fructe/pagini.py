#!/usr/bin/env python3
"""Generează paginile legale, 404, robots.txt și sitemap.xml. Completează FIRMA și rulează: python3 fructe/pagini.py"""
import pathlib, datetime
FIRMA = dict(denumire='', cui='', orc='', sediu='', email='', telefon='')   # <- de completat
URL = 'https://beafructe.pages.dev'
OUT = pathlib.Path(__file__).parent / 'public'
azi = datetime.date.today(); LUNI = 'ianuarie februarie martie aprilie mai iunie iulie august septembrie octombrie noiembrie decembrie'.split()
v = lambda k, eticheta: FIRMA[k] or f'<mark>[{eticheta} – de completat]</mark>'
complet = all(FIRMA.values())
LOGO = (OUT / 'index.html').read_text().split('<symbol id="logo"')[1].split('</symbol>')[0]

def pagina(titlu, corp, desc, robots):
    return f'''<!doctype html>
<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{titlu} – Fructé</title><meta name="description" content="{desc}"><meta name="robots" content="{robots}"><link rel="icon" href="/img/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/css/site.css"></head>
<body><svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="logo"{LOGO}</symbol></svg>
<header class="antet jos"><a class="marca" href="/" aria-label="Fructé, prima pagină"><svg aria-hidden="true"><use href="#logo"/></svg></a><nav><a href="/">Înapoi la site</a></nav></header>
<main class="simpla">{corp}</main></body></html>
'''

conf = f'''<h1>Confidențialitate și cookie-uri</h1>
<p><b>Pe scurt:</b> folosim datele din formular doar ca să-ți răspundem la cerere. Nu le vindem, nu facem profilare, nu avem cookie-uri de analiză sau de publicitate.</p>
<h2>Cine suntem</h2>
<p>{v('denumire','Denumirea firmei')}, CUI {v('cui','CUI')}, Registrul Comerțului {v('orc','Nr. Reg. Com.')}, cu sediul în {v('sediu','Adresa sediului')}. Ne scrii la {v('email','E-mail')} sau ne suni la {v('telefon','Telefon')}.</p>
<h2>Ce date prelucrăm și de ce</h2>
<ul><li><b>Cererea din formular:</b> numele, telefonul sau e-mailul, tipul locului, aromele alese și mesajul. Le folosim ca să-ți trimitem prețul și livrarea, la cererea ta, înainte de un eventual contract (GDPR, art. 6 alin. 1 lit. b).</li>
<li><b>Date tehnice:</b> adresa IP și tipul de browser, prelucrate de serviciul de găzduire pentru a livra și a proteja site-ul (interes legitim, art. 6 alin. 1 lit. f).</li></ul>
<h2>Cât le păstrăm</h2><p>Cererile se șterg automat după 12 luni. Dacă devii client, documentele de facturare se păstrează cât cere legea contabilă.</p>
<h2>Cine le mai vede</h2><p>Cloudflare, care găzduiește site-ul și stochează cererile. Dacă datele ajung în afara Spațiului Economic European, transferul se face pe baza Cadrului UE–SUA privind confidențialitatea datelor sau a clauzelor contractuale standard.</p>
<h2>Cookie-uri și stocare locală</h2><p>Site-ul nu pune cookie-uri. Ține minte lada ta în browser, sub numele <b>fructe_lada</b>, ca să n-o pierzi când închizi pagina. E strict necesară pentru funcția cerută de tine, nu ajunge la noi până nu trimiți cererea și se șterge după trimitere sau când ștergi datele site-ului din browser.</p>
<h2>Drepturile tale</h2><p>Poți cere accesul la date, corectarea, ștergerea, restricționarea sau portabilitatea lor și te poți opune prelucrării. Răspundem în cel mult o lună. Poți depune plângere la ANSPDCP: <a href="https://www.dataprotection.ro" rel="noopener noreferrer">www.dataprotection.ro</a>.</p>
<p>Ultima actualizare: {azi.day} {LUNI[azi.month-1]} {azi.year}</p>'''
(OUT/'confidentialitate.html').write_text(pagina('Confidențialitate și cookie-uri', conf, 'Cum folosește Fructé datele tale și ce păstrează site-ul în browser.', 'index,follow' if complet else 'noindex,follow'))
(OUT/'404.html').write_text(pagina('Pagina nu există', '<h1>Sticla asta e goală.</h1><p>Pagina pe care o cauți nu există sau s-a mutat.</p><p><a class="buton verde" href="/">Mergi la prima pagină</a></p>', 'Pagina nu există.', 'noindex'))
(OUT/'robots.txt').write_text(f'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {URL}/sitemap.xml\n')
(OUT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{URL}{p}</loc><lastmod>{azi}</lastmod></url>\n' for p in (['/', '/confidentialitate'] if complet else ['/'])) + '</urlset>\n')
print('ok; date firmă', 'complete' if complet else 'LIPSĂ')
