const js = require("@eslint/js");
const globals = require("globals");
const tseslint = require("typescript-eslint");

module.exports = [
    {
        ignores: ["dist", "node_modules", "uploads", "test/**", "**/*.spec.ts", "**/*.test.ts"],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        files: ["**/*.{ts,js}"],
        languageOptions: {
            ecmaVersion: 2020,
            sourceType: "module",
            globals: globals.node,
        },
        rules: {
            "@typescript-eslint/no-explicit-any": "warn",
            "@typescript-eslint/no-wrapper-object-types": "warn",
            "@typescript-eslint/no-unused-vars": [
                "error",
                { 
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_"
                },
            ],
        },
    },
    {
        files: ["**/*.config.js"],
        rules: {
            "@typescript-eslint/no-require-imports": "off",
        },
    },
];
