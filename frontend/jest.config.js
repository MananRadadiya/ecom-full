const nextJest = require('next/jest');

const createJestConfig = nextJest({ dir: './' });

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  // Exclude .next build output and e2e playwright specs
  modulePathIgnorePatterns: ['<rootDir>/.next/'],
  testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/.next/', '<rootDir>/e2e/'],
  // Ensure src/ is in the module resolution roots
  modulePaths: ['<rootDir>'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};

// Async wrapper: merges our config ON TOP of next/jest's generated config
// so our moduleNameMapper entries take priority over next/jest defaults.
async function jestConfig() {
  const nextConfig = await createJestConfig(customJestConfig)();
  return {
    ...nextConfig,
    moduleNameMapper: {
      // Our @/ alias first, then next/jest's mappers (CSS modules, images, etc.)
      ...customJestConfig.moduleNameMapper,
      ...nextConfig.moduleNameMapper,
    },
    testPathIgnorePatterns: customJestConfig.testPathIgnorePatterns,
    modulePathIgnorePatterns: customJestConfig.modulePathIgnorePatterns,
  };
}

module.exports = jestConfig;
