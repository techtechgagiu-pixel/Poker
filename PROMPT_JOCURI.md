# Prompt pentru Claude Code — platformă multiplayer: Table, Șah și alte jocuri

> Copiază tot ce e sub linie și dă-l lui Claude Code. Modifică secțiunea „Ce vreau acum” după nevoie.

---

Construiește o **platformă web multiplayer de jocuri de masă** sub brandul **Gagiu's WorkArt**, pentru jucat live cu prietenii, de pe telefon (din browser, fără instalare) și de pe calculator. Primele jocuri: **Table** (backgammon, variantele românești) și **Șah**. Platforma trebuie făcută astfel încât să pot adăuga ușor alte jocuri (Remi, Septică, Macao, Moara, Dame etc.).

## Ce vreau acum
1. Platforma comună (camere, lobby, jucători, boți, spectatori, chat, voce/video, sunete) + **Table**.
2. Apoi **Șah**.
3. Fiecare joc nou se adaugă ca un modul separat, fără să atingă celelalte jocuri.

Lucrează în etape. După fiecare etapă: teste, deploy pe staging, apoi îmi arăți și îmi spui ce e verificat și ce nu.

## Reguli de lucru (obligatorii)
- **Nu inventa rezultate.** Dacă n-ai rulat sau n-ai verificat ceva, spune clar „neverificat”. Raportează testele exact cum au ieșit.
- **Regulile jocului le confirm eu înainte de cod.** Pentru fiecare joc scrie întâi `RULES_<JOC>.md` cu regulile, variantele și regulile „de casă” posibile, și **întreabă-mă** ce variantă jucăm. (La Septică am pierdut timp pentru că regulile n-au fost confirmate de la început.)
- **Nu folosi servicii plătite** fără să mă întrebi. Nu folosi asset-uri sau librării cu licență incertă. Sunetele se generează în browser (WebAudio), fără fișiere audio luate de pe net. Pentru librării GPL (de ex. Stockfish) întreabă-mă întâi.
- **Nu atinge DNS-ul sau alte proiecte** de pe domeniu, în afara subdomeniului jocului.
- Commit-uri mici și clare. Fiecare etapă e deployată și verificată pe staging înainte de producție.
- Explică-mi în română, pe scurt, ce ai făcut.

## Arhitectură (ce a mers bine la Remi)
- **Cloudflare Workers + Durable Objects + D1 + R2.** Un Durable Object per cameră (`GameRoom`), cu WebSocket Hibernation și o singură alarmă pentru timere și boți. D1 pentru conturi, statistici și istoric, R2 pentru fișierele statice servite de Worker, plus un cron de backup zilnic.
- **Server autoritar.** Toată logica de joc rulează pe server. Clientul trimite doar intenții (`{t:'act', aid, v, a}`), iar serverul validează totul. Zarurile și amestecarea se fac pe server cu `crypto.getRandomValues`.
- **Motoare de joc pure și deterministe** în `src/engine/<joc>.ts`, fără I/O și ușor de testat. Fiecare joc implementează aceeași interfață:
  `newGame(players, opts, rng, now)`, `legalMoves(state, seat)`, `applyMove(state, seat, move, now)`, `autoMove(state, seat)` (la expirarea timpului), `view(state, seat|null)` (filtrat per jucător, fără informații ascunse), `bot(view, level, rng)`, `isOver/result`, `sanitizeOpts(opts)`.
- **Registru de jocuri.** Camera are un câmp `kind` (`'table' | 'sah' | ...`) și deleagă la modulul jocului. Lobby-ul afișează opțiunile din schema jocului. Fiecare joc are propria componentă de masă în `src/web/games/<joc>/`.
- **Versiune de stare** (`v`) la fiecare schimbare. Clientul trimite acțiuni cu `aid` unic, iar serverul ignoră duplicatele și răspunde cu `ack`. O singură acțiune în zbor, ca să nu existe dublu-click sau mutări duble.
- React 18 + Vite + Zustand. Masa e un canvas fix (de ex. 1600 de lățime) scalat la ecran (`useFit`), cu offset pentru safe-area. Variabila CSS `--fit` face ca butoanele să aibă mereu mărime de deget pe telefon.
- **i18n ro/en**, cu româna implicită.
- **Medii separate:** staging (`<joc>-dev.domeniu`) și producție. Scripturi: `scripts/deploy.sh staging|production`. Admin la `/admin`, protejat cu Cloudflare Access.

## Funcții comune ale platformei (reutilizate de toate jocurile)
- **Camere cu cod** (6 caractere) și link de invitație, cu butoane Copiază/Share. O pagină de lobby arată locurile, cine e gata, setările gazdei și regulile.
- **Tab-uri de joc** pe prima pagină: Remi / Table / Șah / … Fiecare joc are pagina lui de reguli.
- **Boți** pe trei niveluri (ușor/mediu/greu). Gazda pune un bot pe orice loc liber, iar locurile goale se pot umple automat.
- **Spectatori și coadă:** cine intră peste o masă plină devine spectator și ia automat primul loc liber. Cineva poate intra și după start, luând locul unui bot.
- **Robotul joacă în locul tău** când ieși din aplicație, ai ieșit pe fundal sau te-ai deconectat, până revii. Există și buton **AUTO**. Reconectarea se face cu token salvat local.
- **Timer de mutare** vizibil doar la jucătorul care e la rând. La expirare se face mutarea automată.
- **E clar când e rândul tău:** text mare „E RÂNDUL TĂU!” care apare scurt, ramă aurie care pulsează pe zona ta, vibrație pe telefon, sunet și notificare dacă tab-ul e în fundal.
- **Perspectivă:** tu ești mereu jos, iar ceilalți sunt așezați relativ la tine.
- **Chat** cu mesaje rapide și reacții emoji. **Reacții sonore** (👏 😂 🐔 🥁 🎺 🎉 💥 😘) se aud la toată masa, fiecare o dată pe meci de jucător, cu limita impusă pe server.
- **Voce și video** prin WebRTC mesh, cu semnalizarea prin WebSocket-ul camerei și TURN Cloudflare (secrete în Worker). Butoane mari 🎤 📷, avatare **rotunde** în care intră frumos camera, click pe avatar pentru mărire, plus un panou de diagnostic cameră/microfon în meniu.
- **Voturi:** pauză, remiză și salvare partidă.
- **Clasament pe sesiune / serie** (cine câte a câștigat) și statistici în D1.
- **La final:** totul se vede pe față (mâna fiecăruia, poziția finală) și se poate da revanșă.
- **Glume:** dacă faci o greșeală „de neiertat” (la Remi era aruncatul jokerului), vine un ciocan, crapă ecranul și scrie „Ești prost rău :)))”. Pentru fiecare joc găsește un moment potrivit: la Table, când îți lași o poartă descoperită inutil; la Șah, când îți lași dama în priză.
- **Teme vizuale** (implicit „Royal Mahogany”, plus încă vreo 3). Ambient sonor opțional. Toate sunetele sunt sintetizate.

## Mobil (foarte important — majoritatea joacă din browserul telefonului)
- Layout landscape ca principal, dar jucabil și în portrait. Respectă safe-area (notch, Dynamic Island).
- Butoanele de sus și meniul de jos trebuie să fie **mari și ușor de apăsat** (minim ~44 px pe ecran, cu zonă de atingere extinsă și `touch-action: manipulation`). Bara de sus nu are voie să acopere jucătorul de sus: butoanele stau lângă el și se dimensionează după spațiul rămas.
- Buton de fullscreen, plus un mesaj pe iOS cum se adaugă pe ecranul principal. Aplicația e PWA.
- Meniurile popup nu ies din ecran și se închid la click în afara lor.
- Testează cu Playwright pe viewport-uri de telefon (iPhone landscape/portrait, Android) și desktop. Fă capturi și uită-te la ele înainte să zici că e gata.

## Table (backgammon) — de confirmat cu mine înainte de cod
- Variante propuse: **Table clasic / Portes** (cu lovire, „poartă”), **Table lungi** (Fevga, fără lovire) și opțional **Plakoto** (blocare). Partidă până la N puncte, cu marț (gammon) și opțional marț dublu sau zarul de dublare.
- Zaruri pe server cu animație. Dublele se joacă de patru ori. Ești obligat să folosești ambele zaruri când se poate, iar dacă nu, zarul mare.
- UI: trage sau atinge piesa, se evidențiază destinațiile legale, undo în tura curentă, buton „Gata” și mutare automată când există o singură variantă.
- Bot: ușor = aleator legal, mediu = euristici, greu = căutare pe un pas sau doi cu evaluare.
- Teste: toate cazurile de mutări legale (bară, scoatere, blocaje, zaruri nefolosibile).

## Șah — de confirmat cu mine înainte de cod
- Regulile complete: rocadă, en passant, promovare, șah, mat, pat, regula de 50 de mutări, triplă repetiție, material insuficient.
- Ceas: bullet/blitz/rapid cu increment. Oferte de remiză, abandon, flip tablă, istoric mutări (SAN) și export PGN.
- UI: drag-and-drop și tap-tap, evidențierea mutărilor legale și a ultimei mutări, premove opțional, sunete la mutare/captură/șah.
- Bot: motor propriu alpha-beta pe niveluri (fără Stockfish fără acordul meu). Spectatorii văd tabla și ceasurile.
- Teste: perft pe pozițiile standard, ca să fie sigur că generatorul de mutări e corect.

## Teste și verificare
- Vitest pentru motoare (reguli, cazuri limită, boți care termină mereu jocul fără blocaje).
- Playwright e2e pe staging și pe producție: creare cameră, intrare cu cod, joc complet cu boți, 2–4 jucători reali simulați, spectator, reconectare, voce/video între 2–4 browsere.
- Un test de „soak” pe staging: multe partide cu boți, fără erori.

## Livrare
- `README.md` cu arhitectura și cum adaug un joc nou (checklist).
- `RULES_<JOC>.md` pentru fiecare joc și `CHANGELOG.md`.
- La final îmi dai linkurile (staging și producție), ce e verificat, ce nu, și ce propui mai departe.
