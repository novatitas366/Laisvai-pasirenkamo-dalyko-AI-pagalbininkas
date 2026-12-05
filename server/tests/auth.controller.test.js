import { jest, describe, test, expect, beforeEach } from '@jest/globals'

const mockFindUserByEmail = jest.fn()
const mockRegister = jest.fn()
const mockVerify = jest.fn()
const mockSign = jest.fn()

await jest.unstable_mockModule('../src/modules/auth/auth.service.js', () => ({
  findUserByEmail: mockFindUserByEmail,
  register: mockRegister,
}))

await jest.unstable_mockModule('argon2', () => ({
  default: { verify: mockVerify },
}))

await jest.unstable_mockModule('jsonwebtoken', () => ({
  default: { sign: mockSign },
}))

const { login, registerHandler } = await import('../src/modules/auth/auth.controller.js')

function makeRes() {
  return { status: jest.fn().mockReturnThis(), json: jest.fn() }
}

const USER = { id: 42, email: 'testas@pavyzdys.lt', password_hash: '$argon2id$hash' }

beforeEach(() => {
  jest.clearAllMocks()
  process.env.JWT_SECRET = 'test-secret'
})

describe('auth.controller – login', () => {
  test('400, kai nepateiktas el. paštas', async () => {
    const res = makeRes()
    const next = jest.fn()

    await login({ body: { password: 'slaptazodis123' } }, res, next)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({ error: 'El. paštas ir slaptažodis yra privalomi' })
    expect(mockFindUserByEmail).not.toHaveBeenCalled()
  })

  test('400, kai slaptažodis nepateiktas arba sudarytas tik iš tarpų', async () => {
    const res1 = makeRes()
    const res2 = makeRes()

    await login({ body: { email: 'testas@pavyzdys.lt' } }, res1, jest.fn())
    await login({ body: { email: 'testas@pavyzdys.lt', password: '   ' } }, res2, jest.fn())

    expect(res1.status).toHaveBeenCalledWith(400)
    expect(res2.status).toHaveBeenCalledWith(400)
    expect(mockFindUserByEmail).not.toHaveBeenCalled()
  })

  test('401, kai vartotojas nerastas', async () => {
    mockFindUserByEmail.mockResolvedValue(null)
    const res = makeRes()

    await login({ body: { email: 'nera@pavyzdys.lt', password: 'slaptazodis123' } }, res, jest.fn())

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith({ error: 'Neteisingas el. paštas arba slaptažodis' })
    expect(mockVerify).not.toHaveBeenCalled()
  })

  test('401, kai slaptažodis neteisingas', async () => {
    mockFindUserByEmail.mockResolvedValue(USER)
    mockVerify.mockResolvedValue(false)
    const res = makeRes()

    await login({ body: { email: USER.email, password: 'blogas' } }, res, jest.fn())

    expect(mockVerify).toHaveBeenCalledWith(USER.password_hash, 'blogas')
    expect(res.status).toHaveBeenCalledWith(401)
    expect(mockSign).not.toHaveBeenCalled()
  })

  test('200 su JWT, el. paštas apkarpomas ir paverčiamas mažosiomis', async () => {
    mockFindUserByEmail.mockResolvedValue(USER)
    mockVerify.mockResolvedValue(true)
    mockSign.mockReturnValue('jwt-token')
    const res = makeRes()

    await login({ body: { email: '  TESTAS@Pavyzdys.LT ', password: ' slaptazodis123 ' } }, res, jest.fn())

    expect(mockFindUserByEmail).toHaveBeenCalledWith('testas@pavyzdys.lt')
    expect(mockVerify).toHaveBeenCalledWith(USER.password_hash, 'slaptazodis123')
    expect(mockSign).toHaveBeenCalledWith({ userId: 42 }, 'test-secret', { expiresIn: '7d' })
    expect(res.status).not.toHaveBeenCalled()
    expect(res.json).toHaveBeenCalledWith({
      message: 'Prisijungimas sėkmingas',
      token: 'jwt-token',
      user: { id: 42, email: 'testas@pavyzdys.lt' },
    })
  })

  test('klaida perduodama next(), kai servisas išmeta išimtį', async () => {
    const err = new Error('DB klaida')
    mockFindUserByEmail.mockRejectedValue(err)
    const res = makeRes()
    const next = jest.fn()

    await login({ body: { email: USER.email, password: 'slaptazodis123' } }, res, next)

    expect(next).toHaveBeenCalledWith(err)
    expect(res.json).not.toHaveBeenCalled()
  })
})

describe('auth.controller – registerHandler', () => {
  test('201 ir naujo vartotojo ID', async () => {
    mockRegister.mockResolvedValue({ id: 7 })
    const res = makeRes()

    await registerHandler({ body: { email: 'naujas@pavyzdys.lt', password: 'Slaptazodis1!' } }, res, jest.fn())

    expect(mockRegister).toHaveBeenCalledWith('naujas@pavyzdys.lt', 'Slaptazodis1!')
    expect(res.status).toHaveBeenCalledWith(201)
    expect(res.json).toHaveBeenCalledWith({ message: 'User registered successfully', userId: 7 })
  })

  test('klaida (pvz., 409 dublikatas) perduodama next()', async () => {
    const err = Object.assign(new Error('Toks el. paštas jau egzistuoja'), { status: 409 })
    mockRegister.mockRejectedValue(err)
    const res = makeRes()
    const next = jest.fn()

    await registerHandler({ body: { email: USER.email, password: 'Slaptazodis1!' } }, res, next)

    expect(next).toHaveBeenCalledWith(err)
    expect(res.status).not.toHaveBeenCalled()
  })
})
