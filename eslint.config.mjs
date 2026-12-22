import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { includeIgnoreFile } from "@eslint/config-helpers";
import eslint from "@eslint/js";
import { defineConfig } from "eslint/config";
import jsxA11y from "eslint-plugin-jsx-a11y";
import prettierRecommended from "eslint-plugin-prettier/recommended";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unicorn from "eslint-plugin-unicorn";
import globals from "globals";
import tsEslint from "typescript-eslint";

const gitignorePath = fileURLToPath(new URL(".gitignore", import.meta.url));

// react is a devDependency of the react/ workspace only, so resolve it from there
const require = createRequire(new URL("react/", import.meta.url));
const { version: reactVersion } = require("react/package.json");

export default defineConfig(
  includeIgnoreFile(gitignorePath, "Imported .gitignore patterns"),
  {
    ignores: ["inet-henge.*", "vendor/", "plugins/*/plugin*.js"],
  },

  {
    languageOptions: {
      ecmaVersion: 2021,
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },

  eslint.configs.recommended,
  {
    rules: {
      "object-shorthand": ["error", "properties"],
    },
  },

  tsEslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unused-vars": ["error", { ignoreRestSiblings: true }],
    },
  },

  react.configs.flat.recommended,
  react.configs.flat["jsx-runtime"],
  {
    // Without settings.react.version, eslint-plugin-react warns and checks rules against the latest React version.
    // "detect" makes eslint-plugin-react 7.37.5 call context.getFilename(), which ESLint 10 removed. Set the installed
    // React version here instead.
    settings: {
      react: {
        version: reactVersion,
      },
    },
    rules: {
      "react/jsx-boolean-value": "error",
      "react/jsx-curly-brace-presence": "error",
      "react/jsx-no-useless-fragment": ["error", { allowExpressions: true }],
      "react/jsx-sort-props": [
        "error",
        {
          callbacksLast: true,
          shorthandFirst: true,
          reservedFirst: true,
        },
      ],
      "react/prop-types": "off",
      "react/react-in-jsx-scope": "off",
    },
  },

  jsxA11y.flatConfigs.recommended,
  {
    rules: {
      "jsx-a11y/anchor-is-valid": [
        "error",
        {
          components: ["Link"],
          specialLink: ["hrefLeft", "hrefRight"],
          aspects: ["invalidHref", "preferButton"],
        },
      ],
    },
  },

  reactHooks.configs.flat.recommended,

  prettierRecommended,
  {
    rules: {
      curly: ["error", "all"], // eslint-config-prettier turns off curly, and "all" does not conflict with prettier
    },
  },

  unicorn.configs.recommended,
  {
    rules: {
      "unicorn/consistent-boolean-name": "off",
      "unicorn/consistent-class-member-order": "off",
      "unicorn/filename-case": "off",
      "unicorn/name-replacements": "off",
      "unicorn/no-array-reduce": "off",
      "unicorn/no-array-sort": "off", // toSorted() needs es2023, tsconfig targets es2017
      "unicorn/no-asterisk-prefix-in-documentation-comments": "off",
      "unicorn/no-await-expression-member": "off",
      "unicorn/no-computed-property-existence-check": "off",
      "unicorn/no-nested-ternary": "off",
      "unicorn/no-null": "off",
      "unicorn/number-literal-case": "off", // conflicts with prettier
      "unicorn/prefer-at": "off", // at() needs es2022, tsconfig targets es2017
      "unicorn/prefer-module": "off",
      "unicorn/prefer-node-protocol": "off",
      "unicorn/prefer-string-replace-all": "off", // replaceAll() needs es2021, above both tsconfig targets
      "unicorn/prefer-switch": "off",
      "unicorn/single-line-block-comment-style": "off", // the multiline autofix expands /** */ without the leading " * " marker
    },
  },

  {
    plugins: { "simple-import-sort": simpleImportSort },
    rules: {
      "simple-import-sort/exports": "error",
      "simple-import-sort/imports": "error",
    },
  },
);
