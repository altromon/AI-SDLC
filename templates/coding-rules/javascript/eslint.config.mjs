// AI-SDLC: Immutable Strict Coding & Test Rules for JavaScript (ESLint 9 Native Flat Config)
export default [
  {
    ignores: ["**/dist/**", "**/build/**", "**/coverage/**", "**/node_modules/**", "**/.git/**", "**/templates/**", "**/bin/**", "**/obj/**"]
  },
  {
    files: ["**/*.js", "**/*.jsx", "**/*.mjs", "**/*.cjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        console: "readonly",
        process: "readonly",
        Buffer: "readonly",
        URL: "readonly",
        URLSearchParams: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly",
        setInterval: "readonly",
        clearInterval: "readonly",
        fetch: "readonly",
        globalThis: "readonly",
        window: "readonly",
        document: "readonly",
        module: "readonly",
        require: "readonly",
        exports: "readonly",
        __dirname: "readonly",
        __filename: "readonly"
      }
    },
    rules: {
      "no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
      "no-undef": "error",
      "no-var": "error",
      "prefer-const": "error",
      "eqeqeq": ["error", "always"],
      "no-eval": "error",
      "no-implied-eval": "error"
    }
  },
  {
    files: ["**/*.spec.js", "**/*.test.js", "**/*.spec.mjs", "**/*.test.mjs"],
    languageOptions: {
      globals: {
        describe: "readonly",
        it: "readonly",
        test: "readonly",
        expect: "readonly",
        beforeEach: "readonly",
        afterEach: "readonly",
        beforeAll: "readonly",
        afterAll: "readonly",
        vi: "readonly",
        jest: "readonly"
      }
    },
    rules: {
      "no-restricted-globals": [
        "error",
        { "name": "fit", "message": "Focused tests (fit) are forbidden by AI-SDLC." },
        { "name": "fdescribe", "message": "Focused suites (fdescribe) are forbidden by AI-SDLC." },
        { "name": "xit", "message": "Skipped tests (xit) are forbidden by AI-SDLC." },
        { "name": "xdescribe", "message": "Skipped suites (xdescribe) are forbidden by AI-SDLC." }
      ]
    }
  }
];
