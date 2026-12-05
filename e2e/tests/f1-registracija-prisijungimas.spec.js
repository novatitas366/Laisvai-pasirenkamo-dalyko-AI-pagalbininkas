import { test, expect } from '@playwright/test'

const EXISTING_EMAIL = 'testas@pavyzdys.lt'
const VALID_PASSWORD = 'Testas123!'

function registerForm(page) {
  return {
    email: page.getByPlaceholder('vardas@example.com'),
    password: page.getByPlaceholder('Įveskite slaptažodį'),
    confirm: page.getByPlaceholder('Pakartokite slaptažodį'),
    submit: page.getByRole('button', { name: 'Registruotis' }),
  }
}

function trackRequests(page, path) {
  const sent = []
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().includes(path)) sent.push(req.url())
  })
  return sent
}

test.describe('F1: registracija (/register)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/register')
  })

  test('F1-1: tuščia registracijos forma', async ({ page }) => {
    const f = registerForm(page)
    const sent = trackRequests(page, '/api/auth/register')

    await f.submit.click()

    await expect(page.getByText('Neteisingas el. pašto formatas')).toBeVisible()
    await expect(page.getByText('Slaptažodis neatitinka reikalavimų')).toBeVisible()
    await expect(page).toHaveURL(/\/register$/)
    expect(sent).toHaveLength(0)
  })

  test('F1-2: el. paštas be @', async ({ page }) => {
    const f = registerForm(page)
    const sent = trackRequests(page, '/api/auth/register')

    await f.email.fill('testaspavyzdys.lt')
    await f.password.fill(VALID_PASSWORD)
    await f.confirm.fill(VALID_PASSWORD)
    await f.submit.click()

    await expect(page.getByText('Neteisingas el. pašto formatas')).toBeVisible()
    await expect(page).toHaveURL(/\/register$/)
    expect(sent).toHaveLength(0)
    await expect(f.email).toHaveValue('testaspavyzdys.lt')
    await expect(f.password).toHaveValue(VALID_PASSWORD)
  })

  test('F1-3: per trumpas slaptažodis', async ({ page }) => {
    const f = registerForm(page)
    const sent = trackRequests(page, '/api/auth/register')

    await f.email.fill('naujas@pavyzdys.lt')
    await f.password.fill('Ab1!')
    await f.confirm.fill('Ab1!')
    await f.submit.click()

    await expect(page.getByText('Slaptažodis neatitinka reikalavimų')).toBeVisible()
    await expect(page).toHaveURL(/\/register$/)
    expect(sent).toHaveLength(0)
    await expect(f.email).toHaveValue('naujas@pavyzdys.lt')
  })

  test('F1-4: slaptažodis be specialaus simbolio', async ({ page }) => {
    const f = registerForm(page)
    const sent = trackRequests(page, '/api/auth/register')

    await f.email.fill('naujas@pavyzdys.lt')
    await f.password.fill('Testas123')
    await f.confirm.fill('Testas123')
    await f.submit.click()

    await expect(page.getByText('Slaptažodis neatitinka reikalavimų')).toBeVisible()
    await expect(page).toHaveURL(/\/register$/)
    expect(sent).toHaveLength(0)
    await expect(f.email).toHaveValue('naujas@pavyzdys.lt')
  })

  test('F1-5: nesutampantys slaptažodžiai', async ({ page }) => {
    const f = registerForm(page)
    const sent = trackRequests(page, '/api/auth/register')

    await f.email.fill('naujas@pavyzdys.lt')
    await f.password.fill(VALID_PASSWORD)
    await f.confirm.fill('Testas123?')
    await f.submit.click()

    await expect(page.getByText('Slaptažodžiai nesutampa')).toBeVisible()
    await expect(page).toHaveURL(/\/register$/)
    expect(sent).toHaveLength(0)
    await expect(f.email).toHaveValue('naujas@pavyzdys.lt')
    await expect(f.password).toHaveValue(VALID_PASSWORD)
  })

  test('F1-6: jau egzistuojantis el. paštas (409)', async ({ page }) => {
    const f = registerForm(page)

    await f.email.fill(EXISTING_EMAIL)
    await f.password.fill(VALID_PASSWORD)
    await f.confirm.fill(VALID_PASSWORD)

    const responsePromise = page.waitForResponse('**/api/auth/register')
    await f.submit.click()
    const response = await responsePromise

    expect(response.status()).toBe(409)
    await expect(page.getByText('Toks el. paštas jau užregistruotas')).toBeVisible()
    await expect(page).toHaveURL(/\/register$/)
    await expect(f.email).toHaveValue(EXISTING_EMAIL)
  })
})

test.describe('F1: prisijungimas (/login)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login')
  })

  test('F1-7: neteisingas slaptažodis (401), el. paštas lieka įvestas', async ({ page }) => {
    const email = page.getByLabel('El. pašto adresas')

    await email.fill(EXISTING_EMAIL)
    await page.getByLabel('Slaptažodis').fill('neteisingas1')

    const responsePromise = page.waitForResponse('**/api/auth/login')
    await page.getByRole('button', { name: 'Prisijungti' }).click()
    const response = await responsePromise

    expect(response.status()).toBe(401)
    await expect(page.getByText('Neteisingas el. paštas arba slaptažodis')).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
    await expect(email).toHaveValue(EXISTING_EMAIL)
    expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
  })

  test('F1-8: tušti prisijungimo laukai', async ({ page }) => {
    const sent = trackRequests(page, '/api/auth/login')
    const email = page.getByLabel('El. pašto adresas')

    await page.getByRole('button', { name: 'Prisijungti' }).click()

    const message = await email.evaluate((el) => el.validationMessage)
    expect(await email.evaluate((el) => el.validity.valueMissing)).toBe(true)
    expect(message).not.toBe('')
    await expect(page).toHaveURL(/\/login/)
    expect(sent).toHaveLength(0)
  })
})
