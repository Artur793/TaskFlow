const { createDefaultPreset } = require('ts-jest');
const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'jsdom',
  transform: {
    ...tsJestTransformCfg,
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(@fullcalendar|preact|@dnd-kit)/)' 
  ],
  moduleNameMapper: {
    '@fullcalendar/react': '<rootDir>/test/mocks/fullCalendar.js',
    '@fullcalendar/daygrid': '<rootDir>/test/mocks/fullCalendarPlugin.js',
    '@fullcalendar/interaction': '<rootDir>/test/mocks/fullCalendarPlugin.js',
    '@fullcalendar/timegrid': '<rootDir>/test/mocks/fullCalendarPlugin.js',
  },
  globals: {
    'ts-jest': {
      tsconfig: '<rootDir>/tsconfig.test.json',
    },
  },
  roots: ['<rootDir>/src', '<rootDir>/test'],
  moduleFileExtensions: ['js', 'jsx', 'ts', 'tsx'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  maxWorkers: 1,
  testTimeout: 30000,
};
