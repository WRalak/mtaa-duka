// Shared Jest set-up for the three Expo apps (component tests with React Native Testing Library).
// Device flows run in Maestro ({customer,shop,rider}/tests/e2e) on an emulator, not here.
const path = require('node:path');

/** Jest config for an app directory: jest-expo preset, tests under tests/, in-memory secure store. */
function expoJestConfig() {
  return {
    preset: 'jest-expo',
    roots: ['<rootDir>/tests'],
    testMatch: ['**/*.test.ts?(x)'],
    testPathIgnorePatterns: ['/e2e/'],
    setupFiles: [path.join(__dirname, 'jest-expo.setup.cjs')],
  };
}

module.exports = { expoJestConfig };
