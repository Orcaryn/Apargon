import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import moduleLayout from './eslint-rules/module-layout.js';
import noLongDashes from './eslint-rules/no-long-dashes.js';
import requireElseIf from './eslint-rules/require-else-if.js';

const constFunctionDeclaration = {
  selector: "VariableDeclaration[kind='const']:has(VariableDeclarator[init.type=/^(ArrowFunctionExpression|FunctionExpression)$/][init.body.type='BlockStatement'])",
};
const avoidOrDefaultMessage = 'Avoid || defaults because they collapse distinct falsy values. Handle the expected state explicitly.';
const restrictedSyntax = [
  {
    selector: "CatchClause ReturnStatement[argument.type='Literal'][argument.value=true]",
    message: 'Never convert an exception into success. Translate it to the boundary contract or let it propagate.',
  },
  { selector: "LogicalExpression[operator='||'][right.type='ArrayExpression'][right.elements.length=0]", message: avoidOrDefaultMessage },
  { selector: "LogicalExpression[operator='||'][right.type='ObjectExpression'][right.properties.length=0]", message: avoidOrDefaultMessage },
  { selector: "LogicalExpression[operator='||'][right.type='Literal']", message: avoidOrDefaultMessage },
  { selector: "LogicalExpression[operator='||'][right.type='TemplateLiteral'][right.expressions.length=0]", message: avoidOrDefaultMessage },
];

export default defineConfig([
  { name: 'workspace/ignores', ignores: ['**/node_modules/**', '**/dist/**', 'bundle/**'] },
  {
    name: 'workspace/prose',
    files: ['**/*.{js,mjs,cjs,ts}'],
    plugins: { dashes: { rules: { 'no-long-dashes': noLongDashes } }, personal: { rules: { 'require-else-if': requireElseIf } } },
    rules: { 'dashes/no-long-dashes': 'error' },
  },
  {
    name: 'workspace/config',
    files: ['eslint.config.mjs', 'eslint-rules/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node, sourceType: 'module' },
  },
  {
    name: 'workspace/app',
    files: ['src/**/*.ts', 'test/**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    plugins: { '@stylistic': stylistic },
    // Types, for the rules below that need them.
    languageOptions: { globals: globals.node, sourceType: 'module', parserOptions: { projectService: true } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      curly: ['error', 'all'],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'init-declarations': ['error', 'always'],
      'arrow-body-style': ['error', 'as-needed'],
      'no-unneeded-ternary': 'error',
      'object-shorthand': 'error',
      'prefer-const': 'error',
      'prefer-object-spread': 'error',
      '@typescript-eslint/no-unused-expressions': ['error', { allowShortCircuit: true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_', ignoreRestSiblings: true, varsIgnorePattern: '^_' }],
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'never', prev: ['const', 'let', 'var'], next: ['const', 'let', 'var'] },
        { blankLine: 'always', prev: '*', next: constFunctionDeclaration },
        { blankLine: 'always', prev: constFunctionDeclaration, next: '*' },
        { blankLine: 'always', prev: '*', next: ['for', 'if', 'switch', 'function'] },
        { blankLine: 'always', prev: 'block-like', next: '*' },
        { blankLine: 'always', prev: '*', next: ['return', 'throw'] },
      ],
      '@stylistic/lines-between-class-members': ['error', 'always', { exceptAfterSingleLine: true }],
      'no-restricted-syntax': ['error', ...restrictedSyntax],
      'personal/require-else-if': 'error',
      // A promise nobody waits for is written void, so a rejection that goes unseen is a choice. Electron ignores what a listener returns, so an async one may be passed.
      '@typescript-eslint/no-floating-promises': ['error', { allowForKnownSafeCalls: [{ from: 'package', package: 'node:test', name: ['test', 'suite'] }] }],
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { arguments: false, properties: false } }],
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
    },
  },
  { name: 'workspace/src', files: ['src/**/*.ts'], plugins: { layout: { rules: { 'module-layout': moduleLayout } } }, rules: { 'layout/module-layout': 'error' } },
  {
    name: 'workspace/src-os',
    files: ['src/**/*.ts'],
    ignores: ['src/**/platform/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...restrictedSyntax,
        { selector: "MemberExpression[object.name=/^(process|os)$/][property.name='platform']", message: 'What differs by OS goes in a platform/ folder.' },
      ],
    },
  },
]);
