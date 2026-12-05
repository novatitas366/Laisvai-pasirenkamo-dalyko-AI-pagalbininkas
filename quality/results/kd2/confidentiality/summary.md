# KD2 – Confidentiality (IDOR) rezultatai

Data: 2026-12-05T15:07:36.075Z  
Įrankis: Jest + Supertest, tikra MySQL DB. Kriterijus: 100 % svetimų resursų užklausų atmesta (401/403/404).

| N (B resursų) | Galinis taškas | Bandymai | Atmesta | Nutekėjo B turinys | Atmetimo % | Vertinimas |
|---|---|---|---|---|---|---|
| 10 | `GET /api/conversations/:id` | 10 | 0 | 10 | **0.0 %** | NETENKINA |
| 10 | `PATCH /api/conversations/:id/rename` | 10 | 0 | 0 | **0.0 %** | NETENKINA |
| 10 | `GET /api/documents/:id` | 10 | 10 | 0 | **100.0 %** | tenkina |
| 10 | `DELETE /api/documents/:id` | 10 | 10 | 0 | **100.0 %** | tenkina |
| 100 | `GET /api/conversations/:id` | 100 | 0 | 100 | **0.0 %** | NETENKINA |
| 100 | `PATCH /api/conversations/:id/rename` | 100 | 0 | 0 | **0.0 %** | NETENKINA |
| 100 | `GET /api/documents/:id` | 100 | 100 | 0 | **100.0 %** | tenkina |
| 100 | `DELETE /api/documents/:id` | 100 | 100 | 0 | **100.0 %** | tenkina |

**Iš viso: 220/440 = 50.0 % atmesta.**
