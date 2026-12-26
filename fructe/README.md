# Fructé – https://beafructe.pages.dev

Site static. Pagina „se bea”: compotul urcă peste hero, ridică sticlele și scade din trei înghițituri.

- `public/js/date.js` – aromele: nume, descriere, culorile lichidului, fructele care plutesc.
- `public/js/lichid.js` – suprafața simulată și shaderul WebGL; `scena.js` – fizica sticlelor, legată de derulare; `site.js` – lada, căutarea, formularul.
- `worker.js` – servește fișierele din R2 și salvează cererile în KV.
- `pagini.py` – pagina de confidențialitate, 404, robots, sitemap. **Completează `FIRMA`** și rulează `python3 fructe/pagini.py`.

```bash
node fructe/dev.mjs                              # local, http://localhost:8788
CLOUDFLARE_API_TOKEN=... node fructe/deploy.mjs  # publică (R2 + KV + Pages)
```

Cererile: Cloudflare → Storage & Databases → KV → `beafructe-comenzi`. Se șterg singure după 12 luni.
