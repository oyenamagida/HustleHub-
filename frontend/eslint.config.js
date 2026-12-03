//ESLint settings for the React frontend.
    //Run with:  npm run lint      (any error or warning will fail the CI pipeline)
import js from "@eslint/js";
import globals from "globals";
import security from "eslint-plugin-security";
export default [
    // dist/ is the build output, not our source
  { ignores: ["dist/**", "coverage/**"] },
  js.configs.recommended,
  security.configs.recommended,
  {
    files: ["**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      //Components are only "used" inside JSX, which this rule can't see without
        //a React plugin, so names starting with a capital letter are skipped
      "no-unused-vars": ["error", { varsIgnorePattern: "^[A-Z_]" }],
    },
  },
  {
        //Tests and the Vite config run in Node, and Vitest provides describe/it/expect
    files: ["src/tests/**", "vite.config.js"],
    languageOptions: { globals: { ...globals.node, ...globals.vitest } },
  },
  {
        //Test code builds fake objects on purpose and never handles user input
    files: ["src/tests/**"],
    rules: { "security/detect-object-injection": "off" },
  },
];