/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  setupFiles: ['<rootDir>/tests/helpers/setupEnv.ts'],
  globalSetup: '<rootDir>/tests/helpers/globalSetup.ts',
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/db/seed.ts', '!src/db/migrate.ts'],
  coverageReporters: ['text', 'text-summary', 'lcov'],
};
