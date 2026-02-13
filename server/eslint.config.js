const js = require("@eslint/js");
const globals = require("globals");
const tseslint = require("typescript-eslint");

module.exports = [
    {
        ignores: ["dist", "node_modules", "uploads"],
    },
    {
        files: ["**/*.{ts,js}"],
        extends: [
            js.configs.recommended,
            tseslint.configs.recommended,
        ],
        languageOptions: {
            ecmaVersion: 2020,
            sourceType: "module",
            globals: globals.node,
        },
    },
];
