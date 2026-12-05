# KD2 – User Error Protection rezultatai

Data: 2026-12-05T18:48Z  
Įrankis: Playwright 1.65.2 (`@playwright/test`, Chromium), tikra MySQL DB, serveris ir klientas paleisti per `webServer`.  
Metrika (ISO/IEC 25023, Avoidance of user operation error): X = A / B, kur A – klaidingi veiksmai, kuriuos sistema sustabdo su aiškiu pranešimu neprarasdama duomenų, B – visi išbandyti klaidingi veiksmai. 1 scenarijus = 1 testas.  
Kriterijus: X = 100 % (visi testai praeina).

| Duomenų rinkinys | Nr. | Klaidingas veiksmas | Sistemos reakcija | Rezultatas |
|---|---|---|---|---|
| F1 registracija / prisijungimas | F1-1 | Tuščia registracijos forma | „Neteisingas el. pašto formatas“, „Slaptažodis neatitinka reikalavimų“ | sustabdyta |
| | F1-2 | El. paštas be @ | „Neteisingas el. pašto formatas“, laukai išlieka | sustabdyta |
| | F1-3 | Per trumpas slaptažodis (`Ab1!`) | „Slaptažodis neatitinka reikalavimų“ | sustabdyta |
| | F1-4 | Be specialaus simbolio (`Testas123`) | „Slaptažodis neatitinka reikalavimų“ | sustabdyta |
| | F1-5 | Nesutampantys slaptažodžiai | „Slaptažodžiai nesutampa“ | sustabdyta |
| | F1-6 | Jau užregistruotas el. paštas | 409, „Toks el. paštas jau užregistruotas“ | sustabdyta |
| | F1-7 | Neteisingas slaptažodis | 401, pranešimas, el. paštas lieka įvestas | sustabdyta |
| | F1-8 | Tušti prisijungimo laukai | naršyklės `required`, užklausa neišsiųsta | sustabdyta |
| F2 pasirenkamų dalykų įvedimas | E1 | Tuščias sąrašas | „Sąrašas negali būti tuščias…“ | sustabdyta |
| | E2 | Pavadinimas > 50 simbolių | 51/50 raudonai, „Pavadinimas per ilgas (maks. 50)“ | sustabdyta |
| | E3 | Kreditai = 0 | „Kreditai turi būti teigiamas skaičius“ | sustabdyta |
| | E4 | Kreditai = −3 | „Kreditai turi būti teigiamas skaičius“ | sustabdyta |
| | E5 | Kreditai neįvesti | „Kreditai privalomi“ | sustabdyta |
| | E6 | Dublikatas „Matematika“ / „ matematika “ | „Šis pavadinimas jau naudojamas sąraše“ | sustabdyta |
| | E7 | Aprašymas > 2000 simbolių | „Aprašymas per ilgas (maks. 2000)“ | sustabdyta |
| | E8 | Klaida dviejų įrašų sąraše | visi 6 laukai išlieka | sustabdyta |
| | **E9** | **Užpildyto įrašo trynimas šiukšliadėžės mygtuku** | **įrašas ištrinamas iš karto, nėra patvirtinimo ir „Atšaukti“** | **NESUSTABDYTA** |

| Duomenų rinkinys | Scenarijai (B) | Sustabdyta (A) | X | Vertinimas |
|---|---|---|---|---|
| **1. F1 registracija / prisijungimas** | 8 | 8 | **100.0 %** | tenkina |
| **2. F2 pasirenkamų dalykų įvedimas** | 9 | 8 | **88.9 %** | NETENKINA |

**Iš viso: 16/17 = 94.1 %.**

Playwright paleidimas: 18 testų, 17 passed, 1 failed (22.6 s). Testas `00-codegen-pirmas.spec.js` (sėkmingas prisijungimas) tik patvirtina aplinką ir į metriką neįtraukiamas.

Neapdoroti duomenys: `results.json` (Playwright JSON reporteris, absoliutūs keliai pakeisti santykiniais).

Pakartoti (MySQL turi veikti):

```powershell
cd e2e; npm install; npx playwright install chromium; npm test
```
