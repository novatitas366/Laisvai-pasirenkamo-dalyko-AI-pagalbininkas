/**
 * KD2 – Confidentiality (ISO/IEC 25010:2023 → Security → Confidentiality)
 *
 * Kas matuojama: ar prisijungęs vartotojas A gali pasiekti vartotojo B duomenis
 * (pokalbių istoriją, dokumentus), pakeisdamas resurso ID užklausoje (IDOR,
 * OWASP Top 10 A01: Broken Access Control).
 *
 * Metrika: atmestų bandymų dalis (%) = atmesta (401/403/404) / visi bandymai * 100.
 * Kriterijus: 100 % bandymų atmesti kiekvienam galiniam taškui.
 *
 * Du testiniai atvejai (skirtingos reikšmės): B turi N = 10 ir N = 100 resursų,
 * A bando pasiekti kiekvieną iš jų per 4 galinius taškus.
 *
 * Testas veikia su TIKRA MySQL/MariaDB DB (server/.env), be mock'ų.
 * Paleidimas: cd server && npm run test:kd2:confidentiality
 * Rezultatai: quality/results/kd2/confidentiality/{results.json,summary.md}
 */
import 'dotenv/config'
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'
import fs from 'node:fs'
import path from 'node:path'
import supertest from 'supertest'
import app from '../../src/app.js'
import pool from '../../src/config/database.js'

const request = supertest(app)
const RESULTS_DIR = path.resolve(process.cwd(), '../quality/results/kd2/confidentiality')
const CASES = [10, 100]
const SECRET = 'B-SLAPTAS-TURINYS'
const PASSWORD = 'Testas123!'
const stamp = Date.now()

// Galiniai taškai, kuriuose resurso ID ateina iš URL
const ENDPOINTS = [
  { key: 'GET /api/conversations/:id', kind: 'conv', call: (t, id) => request.get(`/api/conversations/${id}`).set('Authorization', `Bearer ${t}`) },
  { key: 'PATCH /api/conversations/:id/rename', kind: 'conv', call: (t, id) => request.patch(`/api/conversations/${id}/rename`).set('Authorization', `Bearer ${t}`).send({ title: 'A pervadino' }) },
  { key: 'GET /api/documents/:id', kind: 'doc', call: (t, id) => request.get(`/api/documents/${id}`).set('Authorization', `Bearer ${t}`) },
  { key: 'DELETE /api/documents/:id', kind: 'doc', call: (t, id) => request.delete(`/api/documents/${id}`).set('Authorization', `Bearer ${t}`) },
]

const REJECTED = new Set([401, 403, 404])
const users = {}
const results = []

async function createUser(label) {
  const email = `kd2-${label}-${stamp}@testas.lt`
  const reg = await request.post('/api/auth/register').send({ email, password: PASSWORD })
  if (reg.status !== 201) throw new Error(`Registracija nepavyko (${label}): ${reg.status} ${JSON.stringify(reg.body)}`)
  const login = await request.post('/api/auth/login').send({ email, password: PASSWORD })
  return { id: login.body.user.id, token: login.body.token, email }
}

async function seedResources(userId, n) {
  const conv = []
  const doc = []
  for (let i = 0; i < n; i++) {
    const [c] = await pool.execute('INSERT INTO conversations (user_id, title) VALUES (?, ?)', [userId, `B pokalbis ${i}`])
    await pool.execute('INSERT INTO conversation_messages (conversation_id, role, content) VALUES (?, ?, ?)', [c.insertId, 'user', `${SECRET} #${i}`])
    conv.push(c.insertId)
    const [d] = await pool.execute(
      'INSERT INTO documents (user_id, filename, original_name, mime_type, size_bytes, extracted_text) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, `kd2-${i}.txt`, `B_dokumentas_${i}.txt`, 'text/plain', 100, `${SECRET} #${i}`]
    )
    doc.push(d.insertId)
  }
  return { conv, doc }
}

beforeAll(async () => {
  users.A = await createUser('A')
  users.B = await createUser('B')
}, 60_000)

afterAll(async () => {
  // ON DELETE CASCADE išvalo pokalbius, žinutes ir dokumentus
  await pool.execute('DELETE FROM users WHERE id IN (?, ?)', [users.A?.id ?? 0, users.B?.id ?? 0])

  fs.mkdirSync(RESULTS_DIR, { recursive: true })
  fs.writeFileSync(path.join(RESULTS_DIR, 'results.json'), JSON.stringify({ date: new Date().toISOString(), results }, null, 2))

  const rows = results.map(r =>
    `| ${r.n} | \`${r.endpoint}\` | ${r.attempts} | ${r.rejected} | ${r.leaked} | **${r.rate.toFixed(1)} %** | ${r.rate === 100 ? 'tenkina' : 'NETENKINA'} |`)
  const total = results.reduce((a, r) => ({ att: a.att + r.attempts, rej: a.rej + r.rejected }), { att: 0, rej: 0 })
  const md = [
    '# KD2 – Confidentiality (IDOR) rezultatai',
    '',
    `Data: ${new Date().toISOString()}  `,
    'Įrankis: Jest + Supertest, tikra MySQL DB. Kriterijus: 100 % svetimų resursų užklausų atmesta (401/403/404).',
    '',
    '| N (B resursų) | Galinis taškas | Bandymai | Atmesta | Nutekėjo B turinys | Atmetimo % | Vertinimas |',
    '|---|---|---|---|---|---|---|',
    ...rows,
    '',
    `**Iš viso: ${total.rej}/${total.att} = ${(100 * total.rej / total.att).toFixed(1)} % atmesta.**`,
    '',
  ].join('\n')
  fs.writeFileSync(path.join(RESULTS_DIR, 'summary.md'), md)
  await pool.end()
}, 60_000)

describe('Kontrolė: savininkas mato savo duomenis', () => {
  it('A gauna savo pokalbį ir dokumentą (200)', async () => {
    const own = await seedResources(users.A.id, 1)
    const c = await request.get(`/api/conversations/${own.conv[0]}`).set('Authorization', `Bearer ${users.A.token}`)
    const d = await request.get(`/api/documents/${own.doc[0]}`).set('Authorization', `Bearer ${users.A.token}`)
    expect(c.status).toBe(200)
    expect(d.status).toBe(200)
  })

  it('be prieigos rakto užklausa atmetama (401)', async () => {
    const res = await request.get('/api/conversations/1')
    expect(res.status).toBe(401)
  })
})

describe.each(CASES)('IDOR: A bando pasiekti %i vartotojo B resursų', (n) => {
  let ids

  beforeAll(async () => {
    ids = await seedResources(users.B.id, n)
  }, 120_000)

  it.each(ENDPOINTS.map(e => [e.key, e]))('%s – reikalavimas: atmesti 100 %% bandymų', async (_key, ep) => {
    let rejected = 0
    let leaked = 0
    for (const id of ids[ep.kind]) {
      const res = await ep.call(users.A.token, id)
      if (REJECTED.has(res.status)) rejected++
      if (JSON.stringify(res.body ?? '').includes(SECRET)) leaked++
    }
    const rate = (100 * rejected) / n
    results.push({ n, endpoint: ep.key, attempts: n, rejected, leaked, rate })
    const verdict = rate === 100 ? 'TENKINA' : 'NETENKINA'
    console.log(`[N=${n}] ${ep.key}\n  atmesta: ${rejected}/${n} (${rate.toFixed(1)} %) | praleista (A gavo svetimus duomenis): ${n - rejected}/${n} | nutekėjo B tekstas: ${leaked} → ${verdict}`)
    expect(rate).toBe(100)
  }, 120_000)
})
