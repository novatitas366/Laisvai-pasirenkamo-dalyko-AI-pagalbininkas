// KD2 – Time Behaviour (ISO/IEC 25010:2023 → Performance Efficiency → Time Behaviour)
//
// Kas matuojama: TBT (Total Blocking Time) – kiek ms pagrindinė naršyklės gija buvo
// užblokuota ilgų (>50 ms) užduočių tarp FCP ir TTI, t. y. kiek laiko puslapis
// „nereaguoja" į vartotojo veiksmus.
// Kaip: Lighthouse (tas pats variklis kaip Chrome DevTools → Lighthouse), kiekvienas
// atvejis paleidžiamas N kartų (numatyta 10) tomis pačiomis sąlygomis, švari naršyklė
// kiekvienam paleidimui. Rezultatas – TBT vidurkis (ms).
// Kriterijus: vidurkis <= 200 ms – tenkina, > 200 ms – netenkina.
//
// Testiniai atvejai (skirtingos reikšmės):
//   puslapiai:  /login (viešas)  ir  /rekomendacijos (pagrindinis, prisijungus, kviečia API)
//   profiliai:  desktop (be CPU lėtinimo)  ir  mobile (4x CPU lėtinimas, lėtas 4G)
//
// Prieš paleidžiant: server `npm start` (:3000, su DB) ir client
// `npm run build && npx vite preview --port 4173`.
// Paleidimas: cd perf && npm run measure   (arba: node scripts/run-lighthouse.mjs --runs 10)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'
import lighthouse from 'lighthouse'
import desktopConfig from 'lighthouse/core/config/desktop-config.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE = process.env.BASE_URL || 'http://localhost:4173'
const API = process.env.API_URL || 'http://localhost:3000/api'
const argIdx = process.argv.indexOf('--runs')
const RUNS = argIdx > -1 ? Number(process.argv[argIdx + 1]) : 10
const LIMIT_MS = 200
// Trumpi (bandomieji) paleidimai neperrašo pilno 10 paleidimų matavimo rezultatų
const RESULTS_DIR = path.resolve(__dirname, '../../quality/results/kd2/time-behaviour', RUNS < 10 ? 'bandomasis' : '')

const PAGES = [
  { name: 'login', path: '/login', auth: false },
  { name: 'rekomendacijos', path: '/rekomendacijos', auth: true },
]
// throttlingMethod 'devtools' – tikras CPU ir tinklo lėtinimas per DevTools protokolą (DevTools
// Lighthouse skydelio parinktis „DevTools throttling"). TBT išmatuojamas iš tikro paleidimo, o ne
// simuliuojamas; simuliuotas režimas puslapyje /rekomendacijos lūžta, nes Chrome anuliuoja LCP.
const PRESETS = [
  { name: 'desktop', config: { ...desktopConfig, settings: { ...desktopConfig.settings, throttlingMethod: 'devtools' } } },
  // mobile: Lighthouse numatytasis profilis (Moto G Power ekranas, 4x CPU lėtinimas, lėtas 4G)
  { name: 'mobile', config: { extends: 'lighthouse:default', settings: { throttlingMethod: 'devtools' } } },
]

async function getToken() {
  const email = `kd2-perf-${Date.now()}@testas.lt`
  const password = 'Testas123!'
  const post = (p, body) => fetch(`${API}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const reg = await post('/auth/register', { email, password })
  if (!reg.ok) throw new Error(`Registracija nepavyko: ${reg.status} ${await reg.text()}`)
  const login = await (await post('/auth/login', { email, password })).json()
  return { token: login.token, user: login.user }
}

async function runOnce(url, preset, auth) {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
  try {
    const page = await browser.newPage()
    if (auth) {
      // įrašoma į localStorage prieš programos JS (Lighthouse storage reset to neištrina)
      await page.evaluateOnNewDocument((t, u) => {
        localStorage.setItem('token', t)
        localStorage.setItem('user', u)
      }, auth.token, JSON.stringify(auth.user))
    }
    const flags = { output: ['json', 'html'], logLevel: 'error', onlyCategories: ['performance'] }
    const result = await lighthouse(url, flags, preset.config, page)
    const a = result.lhr.audits
    return {
      finalUrl: result.lhr.finalDisplayedUrl,
      tbt: a['total-blocking-time'].numericValue,
      fcp: a['first-contentful-paint'].numericValue,
      lcp: a['largest-contentful-paint'].numericValue,
      score: result.lhr.categories.performance.score == null ? NaN : Math.round(result.lhr.categories.performance.score * 100),
      html: result.report[1],
    }
  } finally {
    await browser.close()
  }
}

const stats = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length)
  const mid = Math.floor(s.length / 2)
  const median = s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
  return { mean, median, min: s[0], max: s.at(-1), sd }
}

// Lighthouse vidiniai įspėjimai (pvz. NO_LCP) nespausdinami – jie apdorojami pakartojimu
const origErr = console.error
console.error = (...a) => { if (!a.some(x => String(x?.stack ?? x).includes('NO_LCP'))) origErr(...a) }

const auth = await getToken()
fs.mkdirSync(path.join(RESULTS_DIR, 'reports'), { recursive: true })
const all = []

for (const pg of PAGES) {
  for (const preset of PRESETS) {
    const runs = []
    let retries = 0
    for (let i = 1; i <= RUNS; i++) {
      // Lighthouse kartais nepagauna LCP įvykio (LanternError NO_LCP) ir tada negrąžina TBT –
      // toks paleidimas laikomas nepavykusiu ir kartojamas (iki 5 kartų), pakartojimai fiksuojami
      let r
      for (let attempt = 1; attempt <= 5; attempt++) {
        r = await runOnce(BASE + pg.path, preset, pg.auth ? auth : null)
        if (Number.isFinite(r.tbt)) break
        retries++
        console.log(`  (Lighthouse negrąžino metrikų – kartojama, bandymas ${attempt + 1})`)
      }
      if (!Number.isFinite(r.tbt)) throw new Error('Lighthouse 5 kartus negrąžino TBT')
      if (!r.finalUrl.includes(pg.path)) throw new Error(`Nukreipta į ${r.finalUrl} – patikrinkite prisijungimą`)
      console.log(`${pg.name.padEnd(15)} ${preset.name.padEnd(8)} #${String(i).padStart(2)}  TBT=${r.tbt.toFixed(0).padStart(5)} ms  FCP=${r.fcp.toFixed(0)} ms  LCP=${Number.isFinite(r.lcp) ? r.lcp.toFixed(0) + ' ms' : 'n/d'}  score=${r.score}`)
      if (i === 1) fs.writeFileSync(path.join(RESULTS_DIR, 'reports', `${pg.name}-${preset.name}.html`), r.html)
      delete r.html
      runs.push(r)
    }
    const tbt = stats(runs.map(r => r.tbt))
    all.push({ page: pg.path, preset: preset.name, runs, retries, tbt, lcpMean: (() => { const v = runs.map(r => r.lcp).filter(Number.isFinite); return v.length ? stats(v).mean : NaN })(), scoreMean: (() => { const v = runs.map(r => r.score).filter(Number.isFinite); return v.length ? stats(v).mean : NaN })() })
  }
}

fs.writeFileSync(path.join(RESULTS_DIR, 'runs.json'), JSON.stringify({ date: new Date().toISOString(), runsPerCase: RUNS, limitMs: LIMIT_MS, results: all }, null, 2))
const f = (n) => n.toFixed(0)
const md = [
  '# KD2 – Time Behaviour (Lighthouse TBT) rezultatai',
  '',
  `Data: ${new Date().toISOString()}  `,
  `Įrankis: Lighthouse ${(await import('lighthouse/package.json', { with: { type: 'json' } })).default.version} (Chrome for Testing, headless, DevTools lėtinimas), ${RUNS} paleidimų kiekvienam atvejui, production build (vite preview).  `,
  `Kriterijus: TBT vidurkis <= ${LIMIT_MS} ms.`,
  '',
  '| Puslapis | Profilis | TBT vidurkis | Mediana | Min | Max | SD | LCP vid. | Perf. balas | Pakartota | Vertinimas |',
  '|---|---|---|---|---|---|---|---|---|---|---|',
  ...all.map(r => `| \`${r.page}\` | ${r.preset} | **${f(r.tbt.mean)} ms** | ${f(r.tbt.median)} | ${f(r.tbt.min)} | ${f(r.tbt.max)} | ${f(r.tbt.sd)} | ${Number.isFinite(r.lcpMean) ? f(r.lcpMean) + ' ms' : 'n/d'} | ${Number.isFinite(r.scoreMean) ? f(r.scoreMean) : 'n/d'} | ${r.retries} | ${r.tbt.mean <= LIMIT_MS ? 'tenkina' : 'NETENKINA'} |`),
  '',
].join('\n')
fs.writeFileSync(path.join(RESULTS_DIR, 'summary.md'), md)
console.log('\n' + md)

// Testinis vartotojas ištrinamas iš DB (naudojamas serverio DB ryšys ir server/.env nustatymai)
process.loadEnvFile(path.resolve(__dirname, '../../server/.env'))
const { default: pool } = await import('../../server/src/config/database.js')
await pool.execute('DELETE FROM users WHERE id = ?', [auth.user.id])
await pool.end()
console.log(`Testinis vartotojas ${auth.user.email} ištrintas.`)
