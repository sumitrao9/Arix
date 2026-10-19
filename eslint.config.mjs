import { defineConfig } from 'eslint/config'
import tseslint from '@electron-toolkit/eslint-config-ts'
import eslintConfigPrettier from '@electron-toolkit/eslint-config-prettier'
import eslintPluginReact from 'eslint-plugin-react'
import eslintPluginReactHooks from 'eslint-plugin-react-hooks'
import eslintPluginReactRefresh from 'eslint-plugin-react-refresh'

export default defineConfig(
  { ignores: ['**/node_modules', '**/dist', '**/out', '.kilo/**', '.drizzle/**'] },
  tseslint.configs.recommended,
  eslintPluginReact.configs.flat.recommended,
  eslintPluginReact.configs.flat['jsx-runtime'],
  {
    settings: {
      react: {
        version: 'detect'
      }
    }
  },
  {
    files: ['**/*.{js,jsx,ts,tsx,mjs,cjs}'],
    plugins: {
      'react-hooks': eslintPluginReactHooks,
      'react-refresh': eslintPluginReactRefresh
    },
    rules: {
      ...eslintPluginReactHooks.configs.recommended.rules,
      ...eslintPluginReactRefresh.configs.vite.rules,
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
      'no-empty': 'off',
      'react-hooks/exhaustive-deps': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/incompatible-library': 'off',
      'prefer-const': 'off',
      'no-undef': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      'react-hooks/static-components': 'off',
      'react-hooks/purity': 'off',
      'react/no-unescaped-entities': 'off',
      // Warn (not error) on raw hex colors in renderer code. A prior pass
      // moved the shared status/surface palette onto CSS custom properties
      // (--arix-danger, --arix-accent, ...) so theming and the accent engine
      // reach it; ~90 files still carry one-off hex (chart series colors,
      // brand accents) that was out of scope for that pass. Erroring would
      // fail the build on all of them today, so this stays a warning: it
      // surfaces in `npm run lint` for review without blocking anything,
      // and it catches *new* hardcoded colors in code going forward.
      'no-restricted-syntax': [
        'warn',
        {
          selector: 'Literal[value=/^#([0-9a-fA-F]{3}){1,2}$/]',
          message:
            'Raw hex color literal. Prefer an existing --arix-* token (see src/renderer/src/styles/tokens.css) so it responds to theme/accent changes.'
        }
      ]
    }
  },
  {
    files: ['src/renderer/src/theme/accent.ts', 'src/renderer/src/theme/accent.test.ts'],
    rules: {
      // This module's entire job is deriving colors from raw hex input/output
      // (the OS accent, WCAG contrast math) -- it is the implementation
      // behind the tokens, not a consumer of them.
      'no-restricted-syntax': 'off'
    }
  },
  eslintConfigPrettier
)
