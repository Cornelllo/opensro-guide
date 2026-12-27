import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
	{ ignores: ['dist', 'playwright-report', 'test-results'] },
	js.configs.recommended,
	{ files: ['public/**/*.js'], languageOptions: { globals: globals.browser } },
	{
		files: ['**/*.ts'],
		extends: [tseslint.configs.strictTypeChecked],
		languageOptions: { globals: globals.browser, parserOptions: { projectService: true } },
		rules: {
			'@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
			'@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
			// requireElement<T>() is a deliberate typed DOM lookup.
			'@typescript-eslint/no-unnecessary-type-parameters': 'off',
		},
	},
);
