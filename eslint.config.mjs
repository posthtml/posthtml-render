import js from '@eslint/js';
import globals from 'globals';

export default [
  {ignores: ['coverage/**', 'artifacts/**']},
  js.configs.recommended,
  // The published sources run on Node.js 12 without a build step.
  {files: ['src/**/*.js'], languageOptions: {ecmaVersion: 2019}},
  {files: ['**/*.cjs'], rules: {indent: ['error', 2]}},
  {languageOptions: {globals: globals.node}},
];
