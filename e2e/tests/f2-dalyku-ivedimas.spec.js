import { test, expect } from '@playwright/test'

const API = 'http://localhost:3000/api'
const USER = { email: 'testas@pavyzdys.lt', password: 'slaptazodis123' }

let auth

test.beforeAll(async ({ request }) => {
  const res = await request.post(`${API}/auth/login`, { data: USER })
  expect(res.ok(), 'testinis vartotojas turi galėti prisijungti').toBeTruthy()
  auth = await res.json()
})

test.beforeEach(async ({ page }) => {
  await page.addInitScript(({ token, user }) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
  }, auth)
  await page.goto('/pasirenkami-dalykai')
  await expect(page.getByRole('heading', { name: 'Pridėti pasirenkamus dalykus' })).toBeVisible()
})

const card = (page, i) => page.locator('form > div').nth(i)
const nameInput = (page, i = 0) => card(page, i).getByPlaceholder('Pvz.: Dirbtinis intelektas')
const creditsInput = (page, i = 0) => card(page, i).getByPlaceholder('6')
const descInput = (page, i = 0) => card(page, i).getByPlaceholder(/Trumpai apibūdinkite/)
const saveButton = (page) => page.getByRole('button', { name: 'Išsaugoti visus' })
const addButton = (page) => page.getByRole('button', { name: 'Pridėti kitą' })
const trashButton = (page, i) => card(page, i).locator('button.absolute')

function trackSaves(page) {
  const sent = []
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().includes('/api/elective-courses')) sent.push(req.url())
  })
  return sent
}

async function fillEntry(page, i, { name, credits, description }) {
  if (name !== undefined) await nameInput(page, i).fill(name)
  if (credits !== undefined) await creditsInput(page, i).fill(credits)
  if (description !== undefined) await descInput(page, i).fill(description)
}

test.describe('F2: pasirenkamų dalykų įvedimas', () => {
  test('E1: tuščias sąrašas', async ({ page }) => {
    const sent = trackSaves(page)

    await saveButton(page).click()

    await expect(page.getByText('Sąrašas negali būti tuščias. Įveskite bent vieno dalyko pavadinimą.')).toBeVisible()
    expect(sent).toHaveLength(0)
  })

  test('E2: pavadinimas ilgesnis nei 50 simbolių', async ({ page }) => {
    const sent = trackSaves(page)
    const longName = 'A'.repeat(51)

    await fillEntry(page, 0, { name: longName })
    await expect(page.getByText('Pavadinimas negali viršyti 50 simbolių')).toBeVisible()
    await fillEntry(page, 0, { credits: '6' })
    await expect(page.getByText('51/50')).toBeVisible()

    await saveButton(page).click()

    await expect(page.getByText('Pavadinimas per ilgas (maks. 50)')).toBeVisible()
    expect(sent).toHaveLength(0)
    await expect(nameInput(page)).toHaveValue(longName)
  })

  test('E3: kreditai lygūs 0', async ({ page }) => {
    const sent = trackSaves(page)

    await fillEntry(page, 0, { name: 'Dirbtinis intelektas', credits: '0' })
    await saveButton(page).click()

    await expect(page.getByText('Kreditai turi būti teigiamas skaičius')).toBeVisible()
    expect(sent).toHaveLength(0)
    await expect(nameInput(page)).toHaveValue('Dirbtinis intelektas')
  })

  test('E4: neigiami kreditai', async ({ page }) => {
    const sent = trackSaves(page)

    await fillEntry(page, 0, { name: 'Dirbtinis intelektas', credits: '-3' })
    await saveButton(page).click()

    await expect(page.getByText('Kreditai turi būti teigiamas skaičius')).toBeVisible()
    expect(sent).toHaveLength(0)
    await expect(creditsInput(page)).toHaveValue('-3')
  })

  test('E5: kreditai neįvesti', async ({ page }) => {
    const sent = trackSaves(page)

    await fillEntry(page, 0, { name: 'Dirbtinis intelektas' })
    await saveButton(page).click()

    await expect(page.getByText('Kreditai privalomi')).toBeVisible()
    expect(sent).toHaveLength(0)
    await expect(nameInput(page)).toHaveValue('Dirbtinis intelektas')
  })

  test('E6: dublikatas („Matematika“ / „ matematika “)', async ({ page }) => {
    const sent = trackSaves(page)

    await fillEntry(page, 0, { name: 'Matematika', credits: '6' })
    await addButton(page).click()
    await expect(nameInput(page, 1)).toBeVisible()
    await fillEntry(page, 1, { name: ' matematika ', credits: '5' })
    await saveButton(page).click()

    await expect(page.getByText('Šis pavadinimas jau naudojamas sąraše')).toBeVisible()
    expect(sent).toHaveLength(0)
    await expect(nameInput(page, 0)).toHaveValue('Matematika')
    await expect(nameInput(page, 1)).toHaveValue(' matematika ')
  })

  test('E7: aprašymas ilgesnis nei 2000 simbolių', async ({ page }) => {
    const sent = trackSaves(page)
    const longDesc = 'x'.repeat(2001)

    await fillEntry(page, 0, { name: 'Dirbtinis intelektas', credits: '6', description: longDesc })
    await expect(page.getByText('Aprašymas negali viršyti 2000 simbolių')).toBeVisible()

    await saveButton(page).click()

    await expect(page.getByText('Aprašymas per ilgas (maks. 2000)')).toBeVisible()
    expect(sent).toHaveLength(0)
    await expect(descInput(page)).toHaveValue(longDesc)
  })

  test('E8: po klaidos visi įvesti duomenys išlieka', async ({ page }) => {
    const sent = trackSaves(page)
    const first = { name: 'Duomenų bazės', credits: '6', description: 'SQL ir normalizacija' }
    const second = { name: 'Kompiuterių tinklai', credits: '0', description: 'TCP/IP' }

    await fillEntry(page, 0, first)
    await addButton(page).click()
    await expect(nameInput(page, 1)).toBeVisible()
    await fillEntry(page, 1, second)
    await saveButton(page).click()

    await expect(page.getByText('Kreditai turi būti teigiamas skaičius')).toBeVisible()
    expect(sent).toHaveLength(0)
    await expect(nameInput(page, 0)).toHaveValue(first.name)
    await expect(creditsInput(page, 0)).toHaveValue(first.credits)
    await expect(descInput(page, 0)).toHaveValue(first.description)
    await expect(nameInput(page, 1)).toHaveValue(second.name)
    await expect(creditsInput(page, 1)).toHaveValue(second.credits)
    await expect(descInput(page, 1)).toHaveValue(second.description)
  })

  test('E9: užpildyto įrašo trynimas šiukšliadėžės mygtuku', async ({ page }) => {
    let dialogShown = false
    page.on('dialog', async (dialog) => {
      dialogShown = true
      await dialog.dismiss()
    })

    const filled = { name: 'Programų sistemų testavimas', credits: '6', description: 'Jest, Playwright' }
    await fillEntry(page, 0, filled)
    await addButton(page).click()
    await expect(nameInput(page, 1)).toBeVisible()

    await trashButton(page, 0).click()

    const undoVisible = await page
      .getByRole('button', { name: /atšaukti|grąžinti|anuliuoti/i })
      .isVisible()
    const confirmVisible = await page.getByText(/ar tikrai|patvirtinkite/i).isVisible()

    expect(
      dialogShown || confirmVisible || undoVisible,
      'Užpildytas įrašas ištrintas be patvirtinimo ir be galimybės atšaukti'
    ).toBe(true)
    await expect(page.getByPlaceholder('Pvz.: Dirbtinis intelektas').first()).toHaveValue(filled.name)
  })
})
