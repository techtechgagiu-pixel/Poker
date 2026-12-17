# Prompt pentru Claude Code — „Vrei să fii miliardar?”

> Copiază tot ce e sub linie și dă-l lui Claude Code.

---

Fă-mi un joc web de quiz în stilul „Vrei să fii milionar?”, numit **„Vrei să fii miliardar?”**, complet în **limba română**, sub brandul **Gagiu's WorkArt**. Îl publici pe **Cloudflare**, pe domeniul meu **noventra.ro**, la subdomeniul **miliardar.noventra.ro** (staging: **miliardar-dev.noventra.ro**). Vreau ceva mare și spectaculos, care să arate ca o emisiune TV adevărată.

## Reguli de lucru (obligatorii)
- **Fără poze.** Nu folosi fotografii sau imagini luate de pe net. Totul se face din CSS, SVG, gradient-uri, lumini și animații. Iconițele sunt SVG desenate de tine.
- **Fără logo-ul, muzica sau designul original al emisiunii** (sunt marcă înregistrată). Fă-ți propriul design, inspirat de atmosferă: studio întunecat, reflectoare, albastru-violet și auriu.
- **Sunetele se generează în browser** (WebAudio): tensiune, răspuns blocat, corect, greșit, câștig mare, ceas. Fără fișiere audio luate de pe net.
- **Nu inventa rezultate.** Spune clar ce ai testat și ce nu. Arată-mi capturi de pe telefon și de pe desktop.
- **Nu folosi servicii plătite** fără să mă întrebi.
- **Nu atinge alte înregistrări DNS** de pe noventra.ro: doar subdomeniul jocului.
- **Fiecare întrebare trebuie să fie corectă.** Un singur răspuns corect, fără ambiguități și fără informații care se schimbă des. Dacă nu ești sigur de o întrebare, nu o pune.
- Lucrează pe etape: deploy pe staging, îmi arăți, apoi producție. Explică-mi în română ce ai făcut.

## Jocul
- **15 întrebări**, fiecare cu 4 variante (A, B, C, D), din ce în ce mai grele.
- **Scara de câștig**, cu maximul **200 lei** (sumele să se poată edita din admin):
  1 · 2 · 3 · 5 · **10 (prag garantat)** · 15 · 20 · 25 · 35 · **50 (prag garantat)** · 65 · 80 · 100 · 150 · **200 lei**
- Pragurile garantate sunt la întrebarea 5 și la întrebarea 10. Dacă greșești, pleci cu ultimul prag atins.
- Poți **să te retragi** oricând cu suma câștigată până atunci, după o confirmare „Ești sigur?”.
- Înainte să afli dacă e corect, răspunsul trebuie **blocat**: „Răspuns final?”. Urmează câteva secunde de suspans, apoi răspunsul se colorează verde sau roșu.
- **Ajutoare**, fiecare o singură dată pe joc:
  - **50:50**: dispar două răspunsuri greșite.
  - **Întreabă publicul**: grafic animat cu procente. Publicul are dreptate mai des la întrebările ușoare și mai rar la cele grele.
  - **Sună un prieten**: un „prieten” simulat dă un răspuns și spune cât de sigur e, cu aceeași logică de dificultate.
  - **Schimbă întrebarea** (opțional, se activează din setări): primești altă întrebare de același nivel.
- Timer opțional pe întrebare, de exemplu 30 de secunde la primele 5 și 60 de secunde după aceea, dezactivabil din setări.

## Întrebări după IQ (setat de mine)
- În setări (pentru mine, ca administrator) există un **slider de IQ, de la 70 la 150**. El determină cât de grele sunt întrebările pe toată scara: la IQ 80, chiar și întrebarea 15 e accesibilă, iar la IQ 140 primele sunt deja medii și ultimele sunt foarte grele.
- Fiecare întrebare din bază are o **dificultate de la 1 la 10** și o **categorie**: cultură generală, istorie, geografie, România, știință, sport, muzică, film, limba română, logică și matematică, proverbe și expresii, „de-ale casei”.
- Pentru fiecare joc nou, întrebările se aleg aleator după IQ-ul setat și după poziția pe scară, fără repetări pentru același jucător până nu se termină baza.
- Pot alege și **categoriile** care să apară sau nu.
- **Baza de întrebări:** scrie tu minim **600 de întrebări originale în română**, verificate, repartizate pe toate nivelurile și categoriile, într-un fișier JSON. Include și câteva întrebări de logică sau ghicitori la nivelurile mari.
- **Întrebări custom:** în panoul de admin pot adăuga, edita, șterge, importa și exporta întrebări (cu text, 4 variante, cea corectă, dificultate, categorie, explicație opțională). Pot face și un **set special** pentru o petrecere sau o persoană anume, de exemplu „Întrebări despre Gagiu”, pe care îl aleg înainte de joc.
- După fiecare răspuns se poate afișa o scurtă explicație („Știai că…”), care se poate dezactiva.

## Arată mare (animații, fără poze)
- Ecran de start cu reflectoare care se mișcă, titlul care apare spectaculos și butonul „Joacă”.
- Studio: podea cu lumini, fundal cu raze, tranziții între întrebări cu efect de cameră.
- Întrebarea și variantele în casete hexagonale/romboidale specifice. Varianta aleasă se aprinde portocaliu, apoi verde sau roșu cu puls.
- Scara de câștig în dreapta (pe telefon, ascunsă într-un buton), cu suma curentă evidențiată și pragurile garantate în auriu.
- Ajutoarele sunt cercuri care se taie când sunt folosite. Fiecare are animația lui: bare care cresc la public, telefon care sună la prieten.
- Câștig mare: confetti, monede aurii care cad, suma uriașă animată. La 200 de lei: ecran de câștigător, cu numele jucătorului și diplomă SVG descărcabilă.
- Răspuns greșit: luminile scad, sunet dramatic, apoi suma cu care pleci.
- Respectă `prefers-reduced-motion`.

## Moduri de joc
1. **Solo:** joci tu, pe telefon sau pe calculator.
2. **Emisiune (cu prietenii):**
   - Un ecran mare (TV sau laptop) e „studioul”, cu cod de cameră.
   - Concurentul răspunde de pe telefonul lui.
   - Prezentatorul (eu) are pe telefon un panou cu „Răspuns final?”, dezvăluire și ajutoare.
   - Publicul (ceilalți, de pe telefoane) votează pe bune la „Întreabă publicul”.
   - „Sună un prieten” poate trimite întrebarea unui prieten real, care are 30 de secunde să răspundă.
3. **Clasament:** cine a câștigat cât, cu nume și dată. Clasamentul se poate reseta din admin.

## Tehnic
- **Cloudflare Workers** (servește aplicația și API-ul), **D1** pentru întrebări, jocuri și clasament, **R2** sau assets pentru fișierele statice, și **Durable Objects** cu WebSocket pentru modul Emisiune (cu o cameră pe cod).
- **Serverul alege întrebările și verifică răspunsurile.** Răspunsul corect nu ajunge la client înainte ca jucătorul să blocheze varianta, ca să nu se poată trișa din consola browserului.
- **Admin** la `/admin`, protejat cu Cloudflare Access sau parolă. Acolo sunt setările (IQ, sumele de pe scară, timerul, ajutoarele, categoriile, explicațiile), întrebările, seturile custom și clasamentul.
- React + Vite, mobil întâi (telefon în portrait și landscape), butoane mari ușor de apăsat, safe-area pentru iPhone, fullscreen, PWA.
- Teste:
  - unitare: alegerea întrebărilor după IQ, scara și pragurile, ajutoarele, retragerea;
  - Playwright: un joc complet solo și un joc în modul Emisiune cu 3 browsere, pe telefon și desktop, cu capturi.
- Scripturi `deploy.sh staging|production`, `README.md` cu cum adaug întrebări, `CHANGELOG.md`.

## Important despre bani
Cei 200 de lei sunt **suma afișată în joc**. Nu integra plăți și nu cere date bancare. Dacă vreau premii reale, îmi spui ce ar trebui (regulament de concurs etc.) înainte să facem ceva.

## La final
Îmi dai linkurile (staging și producție) și capturi de pe telefon și desktop. Îmi spui clar ce e verificat, ce nu, și ce propui mai departe.
