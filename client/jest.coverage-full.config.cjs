const base = require('./jest.config.cjs')

module.exports = {
  ...base,
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/**/*.test.{js,jsx}',
    '!src/__tests__/**',
    '!src/__mocks__/**',
  ],
  coverageThreshold: undefined,
  coverageDirectory: 'coverage/full',
  coverageReporters: ['text', 'text-summary', 'html', 'json-summary'],
}
