import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'

// `next lint` was removed in Next.js 16, so linting runs through the ESLint CLI
// (`npm run lint`). This is the stock Next.js flat config.
const eslintConfig = defineConfig([
  ...nextVitals,
  {
    rules: {
      // Lint never ran in this repo before (`next lint` had no config and
      // stopped at its setup question), so these three findings are older
      // than the upgrade: app/grants/page.tsx and components/shared/Navbar.tsx
      // set state inside an effect, and components/sections/WhoIsThisFor.tsx
      // links to /learn/ with a plain <a>. They are reported as warnings so
      // the upgrade does not also rewrite working components. Fix them, then
      // delete this block.
      'react-hooks/set-state-in-effect': 'warn',
      '@next/next/no-html-link-for-pages': 'warn',
    },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    // content-engine is a separate app with its own package.json and build.
    'content-engine/**',
    // public/ holds the static scroll page and its vendored scripts.
    'public/**',
  ]),
])

export default eslintConfig
