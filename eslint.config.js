// ESLint settings for the backend (the API in the project root)
//run it  with:  npm run lint      (any error or warning will fail the CI pipeline)
const js = require("@eslint/js");
const globals = require("globals");
const security = require("eslint-plugin-security");
module.exports = [
    //The frontend has its own config and is linted on its own
  { ignores: ["frontend/**", "coverage/**"] },
  //ESLint's recommended rules: catch real bugs (undefined names, unused code)
  js.configs.recommended,
  //eslint-plugin-security: flags patterns that often lead to vulnerabilities,
  //    such as eval, unsafe regular expressions and file paths built from variables
  security.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: { ...globals.node },
    },
    rules: {
        //Express error handlers need all four parameters, so allow "_next"
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    //Test code builds fake objects on purpose and never handles user input
    files: ["tests/**"],
    rules: { "security/detect-object-injection": "off" },
  },
];