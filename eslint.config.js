"use strict";

const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
    js.configs.recommended,
    {
        languageOptions: {
            sourceType: "commonjs",
            globals: globals.node
        },
        rules: {
            "indent": ["error", 4],
            "semi": ["error", "always"],
            "max-len": ["error", 120],
            "one-var": ["error", "never"],
            "no-var": ["error"],
            "no-multiple-empty-lines": ["error", { max: 5, maxEOF: 1, maxBOF: 1 }],
            "space-before-function-paren": ["error", { anonymous: "never", named: "never" }],
            "spaced-comment": ["error", "always", {
                line: { markers: ["/"], exceptions: ["/"] },
                block: { markers: ["*"] }
            }],
            "brace-style": ["error", "stroustrup", { allowSingleLine: true }],
            "arrow-parens": ["error", "always"],
            "no-new-wrappers": ["error"]
        }
    }
];
