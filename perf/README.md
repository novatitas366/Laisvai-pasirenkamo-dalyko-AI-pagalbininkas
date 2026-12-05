# KD2 – Time Behaviour (Arnoldas)

ISO/IEC 25010:2023 → Performance Efficiency → **Time Behaviour**. Metrika: **TBT (Total Blocking Time)**,
vidurkis iš 10 Lighthouse paleidimų. Kriterijus: ≤ 200 ms tenkina.
Įrankis: Lighthouse – https://developer.chrome.com/docs/lighthouse (tas pats variklis kaip Chrome DevTools).

Atvejai: `/login` ir `/rekomendacijos` (prisijungus) × `desktop` ir `mobile` (4x CPU lėtinimas).

```bash
cd perf && npm install && npx puppeteer browsers install chrome
# kitame terminale: cd server && npm start
# kitame terminale: cd client && npm run build && npx vite preview --port 4173
npm run measure          # 10 paleidimų -> quality/results/kd2/time-behaviour/
```

Confidentiality (IDOR) testas: `cd server && npm run test:kd2:confidentiality`
-> `quality/results/kd2/confidentiality/`.
