# Adaptability (ISO/IEC 25010:2023) – E2E funkciniai testai

Paleista: 2026-12-04T16:09:09.710Z · Playwright 1.65.2 · aplinka: mcr.microsoft.com/playwright:v1.65.2-noble (Docker) · production build (vite preview :4173 + API :3000)

| Scenarijus | chromium | firefox | webkit |
|---|:-:|:-:|:-:|
| A: registracija, prisijungimas ir pagrindinis puslapis | ✅ | ✅ | ✅ |
| B: hobio išsaugojimas ir išlikimas po perkrovimo | ✅ | ✅ | ✅ |
| **Praėjo** | 2/2 | 2/2 | 2/2 |

**Formulė:** praėję testai visose naršyklėse / visi testai × 100 % = 6 / 6 × 100 % = **100.0 %**

**Kriterijus:** 100 % – tenkinama, < 100 % – netenkinama → **TENKINAMA ✅**
