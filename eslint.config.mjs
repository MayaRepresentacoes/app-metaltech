import js from '@eslint/js';
import globals from 'globals';
import pluginReact from 'eslint-plugin-react';
import prettier from 'eslint-plugin-prettier';
import babelParser from '@babel/eslint-parser';
import { defineConfig } from 'eslint/config';

export default defineConfig([
  {
    files: ['**/*.{js,mjs,cjs,jsx}'],
    plugins: {
      js,
      react: pluginReact,
      prettier,
    },
    extends: ['js/recommended'],
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {
          plugins: ['@babel/plugin-syntax-jsx'],
        },
      },
      globals: globals.node,
    },
    rules: {
      // React
      'react/prop-types': 'off',

      // Qualidade (relaxado pra não travar)
      'no-unused-vars': 'off',
      'no-empty': 'off',
      'no-useless-escape': 'off',

      // Prettier (auto formatação)
      'prettier/prettier': 'error',
    },
  },
]);
