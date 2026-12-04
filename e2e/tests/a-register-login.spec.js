// Scenarijus A: naujo vartotojo registracija -> prisijungimas -> pagrindinis puslapis
import { test, expect } from '@playwright/test'
import { uniqueUser, mockAi } from './helpers.js'

test('A: registracija, prisijungimas ir pagrindinis puslapis', async ({ page, browserName }) => {
  await mockAi(page)
  const user = uniqueUser(browserName, 'reg')

  // 1. Registracija
  await page.goto('/register')
  await expect(page.getByRole('heading', { name: 'Registracija' })).toBeVisible()
  await page.getByPlaceholder('vardas@example.com').fill(user.email)
  await page.getByPlaceholder('Įveskite slaptažodį').fill(user.password)
  await page.getByPlaceholder('Pakartokite slaptažodį').fill(user.password)
  await page.getByRole('button', { name: 'Registruotis' }).click()

  // Sėkminga registracija nukreipia į prisijungimo puslapį
  await expect(page).toHaveURL(/\/login$/)

  // 2. Prisijungimas
  await page.getByLabel('El. pašto adresas').fill(user.email)
  await page.getByLabel('Slaptažodis').fill(user.password)
  await page.getByRole('button', { name: 'Prisijungti' }).click()
  await expect(page.getByText('Sėkmingai prisijungta!')).toBeVisible()

  // 3. Pagrindinis puslapis (/ -> /rekomendacijos)
  await expect(page).toHaveURL(/\/rekomendacijos$/)
  await expect(page.getByRole('heading', { name: 'Rekomendacijos' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeTruthy()
})
