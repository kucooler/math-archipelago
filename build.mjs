import { build } from 'esbuild'
import { cp, mkdir } from 'node:fs/promises'
await mkdir('dist', { recursive: true })
await cp('public', 'dist', { recursive: true })
await build({
  entryPoints: ['app/main.js'],
  outdir: 'dist',
  external: ['/assets/*'],
  format: 'esm',
  minify: true,
  splitting: true,
  bundle: true,
  target: ['es2021', 'safari15'],
  logLevel: 'info',
})
