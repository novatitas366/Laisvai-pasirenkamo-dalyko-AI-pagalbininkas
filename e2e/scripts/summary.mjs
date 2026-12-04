// Suvestinė: scenarijus × naršyklė iš Playwright JSON rezultatų
import fs from 'node:fs'

const DIR = '../quality/results/kd2/adaptability'
const data = JSON.parse(fs.readFileSync(`${DIR}/results.json`, 'utf8'))
const browsers = ['chromium', 'firefox', 'webkit']
const rows = new Map()

function walk(suite) {
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const status = t.results.at(-1)?.status
      if (!rows.has(spec.title)) rows.set(spec.title, {})
      rows.get(spec.title)[t.projectName] = status === 'passed'
    }
  }
  for (const s of suite.suites ?? []) walk(s)
}
data.suites.forEach(walk)

const total = rows.size * browsers.length
let passed = 0
const lines = [
  '# Adaptability (ISO/IEC 25010:2023) – E2E funkciniai testai',
  '',
  `Paleista: ${new Date(data.stats.startTime).toISOString()} · Playwright ${data.config.version} · aplinka: ${process.env.E2E_ENV ?? 'mcr.microsoft.com/playwright:v1.65.2-noble (Docker)'} · production build (vite preview :4173 + API :3000)`,
  '',
  `| Scenarijus | ${browsers.join(' | ')} |`,
  `|---|${browsers.map(() => ':-:').join('|')}|`,
]
for (const [title, res] of rows) {
  lines.push(`| ${title} | ${browsers.map((b) => (res[b] ? (passed++, '✅') : '❌')).join(' | ')} |`)
}
const pct = ((passed / total) * 100).toFixed(1)
lines.push(
  `| **Praėjo** | ${browsers.map((b) => `${[...rows.values()].filter((r) => r[b]).length}/${rows.size}`).join(' | ')} |`,
)
lines.push(
  '',
  `**Formulė:** praėję testai visose naršyklėse / visi testai × 100 % = ${passed} / ${total} × 100 % = **${pct} %**`,
  '',
  `**Kriterijus:** 100 % – tenkinama, < 100 % – netenkinama → **${pct === '100.0' ? 'TENKINAMA ✅' : 'NETENKINAMA ❌'}**`,
)
fs.writeFileSync(`${DIR}/summary.md`, lines.join('\n') + '\n')
console.log(lines.join('\n'))
