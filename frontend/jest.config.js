module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  // Order matters: asset stubs must match before the `@/` alias.
  moduleNameMapper: {
    '\\.svg$': '<rootDir>/jest/file-mock.js',
    '\\.css$': '<rootDir>/jest/style-mock.js',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testPathIgnorePatterns: ['/node_modules/', '/e2e/'],
};
