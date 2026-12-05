/** KD2 matavimų testai (tikra DB, be coverage slenksčių). */
module.exports = {
  testEnvironment: 'node',
  transform: {},
  testMatch: ['**/tests/kd2/**/*.test.js'],
  testTimeout: 120000,
}
