const { createDefaultPreset } = require("ts-jest");

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import("jest").Config} **/
module.exports = {
    testEnvironment: "node",
    transform: {
        ...tsJestTransformCfg,
    },
    setupFilesAfterEnv: ["./jest.setup.js"],
    globals: {
        "ts-jest": {
            tsconfig: "tsconfig.test.json",
        },
    },
    // Run tests serially to avoid database conflicts
    maxWorkers: 1,
    testTimeout: 30000,
};
