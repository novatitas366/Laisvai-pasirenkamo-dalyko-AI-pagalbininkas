import { test, expect } from '@playwright/test'

test('codegen: sėkmingas prisijungimas su testiniu vartotoju', async ({ page }) => {
  await page.goto('http://localhost:5173/login')
  await page.getByLabel('El. pašto adresas').click()
  await page.getByLabel('El. pašto adresas').fill('testas@pavyzdys.lt')
  await page.getByLabel('Slaptažodis').click()
  await page.getByLabel('Slaptažodis').fill('slaptazodis123')
  await page.getByRole('button', { name: 'Prisijungti' }).click()

  await expect(page.getByText('Sėkmingai prisijungta! Nukreipiama...')).toBeVisible()
  await expect(page).not.toHaveURL(/\/login/)
})
