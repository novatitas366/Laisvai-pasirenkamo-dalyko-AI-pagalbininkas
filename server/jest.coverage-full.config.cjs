const base = require('./jest.config.cjs')

module.exports = {
  ...base,
  collectCoverageFrom: ['src/**/*.js', '!src/**/*.test.js'],
  coverageThreshold: undefined,
  coverageDirectory: 'coverage/full',
  coverageReporters: ['text', 'text-summary', 'html', 'json-summary'],
}
