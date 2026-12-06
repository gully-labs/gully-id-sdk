// tsup drops module directives when it bundles: put "use client" back on the React entry (Next.js App Router).
import { readFileSync, writeFileSync } from 'node:fs'

for (const f of ['dist/react.js', 'dist/react.cjs']) {
  const s = readFileSync(f, 'utf8')
  if (!s.startsWith("'use client'")) writeFileSync(f, `'use client';\n${s}`)
}
