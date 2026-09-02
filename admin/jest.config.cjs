// Jest configuration for the admin Vite+React project.
// Uses babel-jest to transform JSX/ESM; CSS modules handled by identity-obj-proxy.
module.exports = {
  testEnvironment: 'jest-environment-jsdom',
  transform: {
    '^.+\\.[jt]sx?$': 'babel-jest',
  },
  moduleNameMapper: {
    // Stub CSS/image imports
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '\\.(gif|png|jpg|jpeg|svg|webp)$': '<rootDir>/__mocks__/fileMock.js',
    // Map @/ alias (same as Vite's resolve.alias)
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  transformIgnorePatterns: [
    '/node_modules/(?!(lucide-react)/)',
  ],
};
