#!/usr/bin/env node
// npm create gully-app@latest my-app -- --template next|vite
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const TEMPLATES = ['next', 'vite']
const USAGE = `Usage: create-gully-app <directory> [--template next|vite]

  --template   next (default) or vite
  --help       show this help`

export function parseArgs(argv) {
  const out = { dir: null, template: 'next', help: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--help' || a === '-h') out.help = true
    else if (a === '--template' || a === '-t') out.template = argv[++i]
    else if (a.startsWith('--template=')) out.template = a.slice(11)
    else if (a.startsWith('-')) throw new Error(`Unknown option ${a}.\n\n${USAGE}`)
    else if (!out.dir) out.dir = a
    else throw new Error(`Only one directory, got "${a}" too.\n\n${USAGE}`)
  }
  if (!TEMPLATES.includes(out.template)) throw new Error(`Unknown template "${out.template}". Use next or vite.`)
  return out
}

export function packageName(dir) {
  const n = basename(resolve(dir)).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[._-]+|[._-]+$/g, '')
  return n || 'gully-app'
}

export function scaffold(dir, template) {
  const target = resolve(dir)
  if (existsSync(target) && readdirSync(target).length) throw new Error(`${target} is not empty. Pick a new directory.`)
  mkdirSync(target, { recursive: true })
  cpSync(join(HERE, 'templates', template), target, { recursive: true })
  const demoDir = template === 'next' ? join(target, 'app') : join(target, 'src')
  for (const f of ['Demo.tsx', 'swap.ts', 'demo.css']) cpSync(join(HERE, 'templates', '_shared', f), join(demoDir, f))
  // npm strips .gitignore from packages, so it ships as "gitignore"
  if (existsSync(join(target, 'gitignore'))) renameSync(join(target, 'gitignore'), join(target, '.gitignore'))
  const pkgPath = join(target, 'package.json')
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
  pkg.name = packageName(dir)
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)
  return target
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help || !args.dir) {
    console.log(USAGE)
    process.exit(args.help ? 0 : 1)
  }
  const target = scaffold(args.dir, args.template)
  console.log(`\nCreated a Gully Wallet app (${args.template}) in ${target}\n\nNext:\n  cd ${args.dir}\n  npm install\n  npm run dev\n`)
}

// npm runs the bin through a symlink (node_modules/.bin/create-gully-app), so compare real paths
export function isMain(argv1, self = fileURLToPath(import.meta.url)) {
  if (!argv1) return false
  try {
    return realpathSync(argv1) === realpathSync(self)
  } catch {
    return resolve(argv1) === self
  }
}

if (isMain(process.argv[1])) {
  try {
    main()
  } catch (e) {
    console.error(e.message)
    process.exit(1)
  }
}
