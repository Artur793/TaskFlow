/** @type {import("jest").Config} **/
module.exports = {
    preset: "ts-jest",
    testEnvironment: "node",
    testMatch: ["**/__tests__/**/*.ts", "**/*.spec.ts", "**/*.test.ts"],
    setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
    globals: {
        "ts-jest": {
            tsconfig: "tsconfig.test.json",
        },
    },
    // Run tests serially to avoid database conflicts
    maxWorkers: 1,
    testTimeout: 30000,
};
