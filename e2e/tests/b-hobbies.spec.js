// Scenarijus B: prisijungęs vartotojas užpildo ir išsaugo hobių formą,
// duomenys išlieka po puslapio perkrovimo (įkeliami iš DB, ne iš localStorage)
import { test, expect } from '@playwright/test'
import { API_URL, uniqueUser, mockAi } from './helpers.js'

test('B: hobio išsaugojimas ir išlikimas po perkrovimo', async ({ page, request, browserName }) => {
  await mockAi(page)
  const user = uniqueUser(browserName, 'hob')
  const hobby = { name: 'Fotografija', description: 'Gamtos ir miesto fotografija savaitgaliais' }

  // Paruošimas per API: vartotojas sukuriamas ir prisijungiama (ne šio scenarijaus objektas)
  const reg = await request.post(`${API_URL}/auth/register`, { data: user })
  expect(reg.status()).toBe(201)
  const login = await request.post(`${API_URL}/auth/login`, { data: user })
  expect(login.ok()).toBeTruthy()
  const { token, user: me } = await login.json()

  await page.goto('/login')
  await page.evaluate(([t, u]) => {
    localStorage.setItem('token', t)
    localStorage.setItem('user', JSON.stringify(u))
  }, [token, me])

  // 1. Hobio įvedimas ir išsaugojimas
  await page.goto('/hobiai')
  await expect(page.getByRole('heading', { name: 'Hobiai' })).toBeVisible()
  await expect(page.getByText('Nėra pridėtų hobių')).toBeVisible()
  await page.getByRole('button', { name: /Pridėti hobį/ }).click()
  await page.getByPlaceholder(/^Pavadinimas/).fill(hobby.name)
  await page.getByPlaceholder(/^Aprašymas/).fill(hobby.description)
  await page.getByRole('button', { name: 'Išsaugoti' }).click()
  await expect(page.getByRole('button', { name: 'Išsaugota' })).toBeVisible()

  // 2. Išvalomas localStorage kešas, kad perkrovus duomenys būtų imami tik iš serverio/DB
  await page.evaluate(() => localStorage.removeItem('hobbies'))
  await page.reload()
  await expect(page.getByPlaceholder(/^Pavadinimas/)).toHaveValue(hobby.name)
  await expect(page.getByPlaceholder(/^Aprašymas/)).toHaveValue(hobby.description)

  // 3. Patikrinimas per API, kad įrašas tikrai DB
  const res = await request.get(`${API_URL}/hobbies`, { headers: { Authorization: `Bearer ${token}` } })
  expect(res.ok()).toBeTruthy()
  const saved = await res.json()
  expect(saved).toEqual([expect.objectContaining(hobby)])
})
