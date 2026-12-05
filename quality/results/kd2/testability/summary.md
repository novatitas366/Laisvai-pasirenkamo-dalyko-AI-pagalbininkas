# KD2 – Testability (šakų padengimas) rezultatai

Data: 2026-12-05T18:46Z  
Įrankis: Jest 30 `--coverage` (Istanbul), konfigūracija `jest.coverage-full.config.cjs` (visas `src/`, be `coverageThreshold`).  
Kriterijus: šakų (branch) padengimas >= 75 % (Google Testing Blog: 60 % priimtina, 75 % gera, 90 % pavyzdinga).

| Duomenų rinkinys | Konfigūracija | Failai | Testai | Šakos | Šakų padengimas | Vertinimas |
|---|---|---|---|---|---|---|
| Serveris | dabartinė `jest.config.cjs` | 4 | 192 | 27/28 | 96.42 % | klaidinantis (4 iš 46 failų) |
| **1. Serveris** | pilna, be `auth.controller` testo | 46 | 184 | 132/225 | **58.66 %** | NETENKINA |
| Serveris | pilna, su `auth.controller` testu | 46 | 192 | 140/225 | **62.22 %** | NETENKINA |
| Klientas | dabartinė `jest.config.cjs` | 1 | 168 | – | 100 % | klaidinantis (1 iš 53 failų) |
| **2. Klientas** | pilna | 53 | 168 | 275/571 | **48.16 %** | NETENKINA |

`auth.controller.js`: 0/8 šakų (0 %) prieš 8 naujus unit testus → 8/8 (100 %) po jų.

Silpniausi failai (padengtos šakos / visos):

| Serveris | Šakos | Klientas | Šakos |
|---|---|---|---|
| `src/modules/ai/ai.service.js` | 0/17 | `src/pages/DocumentUploadPage.jsx` | 0/81 |
| `src/scripts/setupDatabase.js` | 0/14 | `src/components/catalog/SubjectsModal.jsx` | 0/46 |
| `src/config/database.js` | 0/10 | `src/pages/ProfilePage.jsx` | 0/40 |
| `src/modules/ai/prompts.js` | 0/10 | `src/pages/RegisterPage.jsx` | 0/36 |
| `src/modules/conversations/conversations.service.js` | 3/10 | `src/components/profile/UniversitySelect.jsx` | 0/19 |
| `src/modules/hobbies/hobbies.controller.js` | 0/4 | `src/pages/LoginPage.jsx` | 0/16 |

Neapdoroti duomenys (Istanbul `json-summary`, kiekvieno failo eilutės, sakiniai, funkcijos, šakos):
`server-pries-auth-testus.json`, `server-po-auth-testu.json`, `client.json`.

Pakartoti:

```powershell
cd server; npm run coverage:current; npm run coverage:full:be-auth; npm run coverage:full
cd ..\client; npm run coverage:current; npm run coverage:full
```
