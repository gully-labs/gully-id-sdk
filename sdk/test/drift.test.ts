/**
 * Drift against the Gully ID server source. Runs only inside the gully-id repo (the server code is next to the SDK);
 * in the public SDK repo the server is not there and these checks are skipped. The README pins are checked everywhere.
 */
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GULLY_ID_CHAINS, HOSTED } from '../src/index.js'

const apiDir = new URL('../../api/src/', import.meta.url)
const inRepo = existsSync(new URL('lib/wallet/walletChains.ts', apiDir))

describe.skipIf(!inRepo)('drift against the server', () => {
  it('production chains match the wallet chain table and the parity list', async () => {
    const { WALLET_CHAINS } = await import('../../api/src/lib/wallet/walletChains.js' as string)
    const { PARITY_CHAINS } = await import('../../api/src/lib/wallet/parity.js' as string)
    const evm = GULLY_ID_CHAINS.filter((c) => c.family === 'evm')
    expect(evm.map((c) => c.id).sort()).toEqual([...PARITY_CHAINS].sort())
    for (const c of evm) {
      if (c.family !== 'evm') continue
      const w = WALLET_CHAINS.find((x: { chainId: number }) => x.chainId === c.id)
      expect(w, String(c.id)).toBeTruthy()
      expect(w.testnet).toBe(false)
      expect(w.accountReady).toBe(true)
      expect(c.name).toBe(w.name)
      expect(c.native.symbol).toBe(w.native.symbol)
      expect(c.explorer).toBe(w.explorer)
    }
  })
  it('hosted versions are the server versions', () => {
    const sdk = readFileSync(new URL('ui/sdk.ts', apiDir), 'utf8')
    expect(sdk).toContain(`'${HOSTED.sdk.version}'`)
    const wallet = readFileSync(new URL('ui/static/wallet-sdk/gully-wallet.js', apiDir), 'utf8')
    expect(/var VERSION = '([0-9.]+)'/.exec(wallet)?.[1]).toBe(HOSTED.walletSdk.version)
  })
})

describe('README pins', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const pins = JSON.parse(readFileSync(new URL('../hosted-pins.json', import.meta.url), 'utf8')) as Record<string, { version: string; url: string; integrity: string }>
  it('README and HOSTED name the same versions and SRI as hosted-pins.json', () => {
    for (const p of Object.values(pins)) {
      expect(readme).toContain(p.url)
      expect(readme).toContain(p.integrity)
    }
    expect(pins.sdk!.version).toBe(HOSTED.sdk.version)
    expect(pins.walletSdk!.version).toBe(HOSTED.walletSdk.version)
    // production first: no test network before the "Test networks" section
    expect(readme.split('## Test networks')[0]).not.toMatch(/485590|testnet/i)
  })
  it.skipIf(!process.env.LIVE_PINS)('hosted-pins.json equals the live manifests (LIVE_PINS=1)', async () => {
    const sdk = (await (await fetch('https://gullyid.xyz/sdk/manifest.json')).json()) as { versions: Record<string, { integrity: string }> }
    expect(sdk.versions[pins.sdk!.version]!.integrity).toBe(pins.sdk!.integrity)
    const w = (await (await fetch('https://gullyid.xyz/wallet-sdk/manifest.json')).json()) as { versions: Record<string, { js: { integrity: string } }> }
    expect(w.versions[pins.walletSdk!.version]!.js.integrity).toBe(pins.walletSdk!.integrity)
  })
})
