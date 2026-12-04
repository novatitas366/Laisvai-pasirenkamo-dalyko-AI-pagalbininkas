# E2E testai (KD2 – Adaptability)

ISO/IEC 25010:2023 → Flexibility → **Adaptability**. Tas pats funkcinių testų rinkinys
paleidžiamas Chromium, Firefox ir WebKit varikliuose be programos kodo pakeitimų.
Kriterijus: 100 % testų praeina visose naršyklėse.

Scenarijai:
- **A** – naujo unikalaus vartotojo registracija → prisijungimas → pagrindinis puslapis (`/rekomendacijos`).
- **B** – prisijungęs vartotojas įveda ir išsaugo hobį; po perkrovimo (be localStorage kešo) duomenys įkeliami iš DB.

DI (Anthropic) užklausos imituojamos per `page.route`. Kiekvienam paleidimui kuriami nauji
`e2e-*@testas.lt` vartotojai, DB nevaloma.

## Paleidimas

```bash
cd e2e && npm install
npm test            # vietoje (Playwright pats paleidžia serverį :3000 ir `vite build && vite preview` :4173)
npm run test:docker # oficialus Playwright Docker atvaizdas (WebKit Arch/CachyOS sistemoje neturi bibliotekų)
npm run summary     # lentelė scenarijus × naršyklė -> quality/results/kd2/adaptability/summary.md
npm run report      # HTML ataskaita
```

`test:docker` naudoja jau veikiančius serverius (`--network host`), todėl prieš jį paleiskite
`npm start` server/ aplanke ir `npm run build && npx vite preview --port 4173` client/ aplanke.
