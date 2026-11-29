import tsParser from '@typescript-eslint/parser';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';

const webapps = [
  {
    files: 'webapps/commonui/src/**/*.{js,jsx,ts,tsx}',
    entryPoint: 'webapps/commonui/src/styles/globals.css'
  },
  {
    files: 'webapps/landlord/src/**/*.{js,jsx,ts,tsx}',
    entryPoint: 'webapps/landlord/src/styles/globals.css'
  },
  {
    files: 'webapps/tenant/src/**/*.{js,jsx,ts,tsx}',
    entryPoint: 'webapps/tenant/src/app/globals.css'
  }
];

export default [
  { ignores: ['**/.next/', '**/public/'] },
  ...webapps.map(({ files, entryPoint }) => ({
    files: [files],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaFeatures: { jsx: true } }
    },
    plugins: { 'better-tailwindcss': betterTailwindcss },
    settings: { 'better-tailwindcss': { entryPoint } },
    rules: {
      'better-tailwindcss/enforce-canonical-classes': 'error',
      'better-tailwindcss/no-deprecated-classes': 'error',
      'better-tailwindcss/no-duplicate-classes': 'error',
      'better-tailwindcss/no-unnecessary-whitespace': 'error',
      'better-tailwindcss/no-conflicting-classes': 'error',
      'better-tailwindcss/no-unknown-classes': [
        'error',
        { ignore: ['^occupied$', '^page-frame$', '^step-name$', '^toaster$'] }
      ]
    }
  }))
];
