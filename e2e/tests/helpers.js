export const API_URL = 'http://localhost:3000/api'

// Unikalus testinis vartotojas kiekvienam paleidimui ir naršyklei (DB nevaloma)
export function uniqueUser(browserName, tag) {
  const stamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`
  return {
    email: `e2e-${tag}-${browserName}-${stamp}@testas.lt`,
    password: 'E2e#Pass1', // 8–12 simb., didžioji, mažoji, skaičius, spec. simbolis
  }
}

// DI (Anthropic) kvietimai niekada nesiunčiami į tikrą API: atsakymas imituojamas
export async function mockAi(page) {
  await page.route('**/api/chat**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ reply: 'Imituotas DI atsakymas (E2E)' }),
    }),
  )
}
