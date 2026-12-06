import { defineConfig } from 'tsup'

export default defineConfig({
  entry: { index: 'src/index.ts', chains: 'src/chains.ts', react: 'src/react/index.tsx', wagmi: 'src/wagmi.ts', rainbowkit: 'src/rainbowkit.ts' },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  splitting: true,
  sourcemap: false,
  target: 'es2020',
  treeshake: true,
  external: ['react', 'react/jsx-runtime', '@wagmi/core'],
})
