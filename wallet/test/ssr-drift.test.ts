import { existsSync, readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GULLY_ID_MARK_PATH, GULLY_WALLET_ICON } from '../src/core/assets.generated'
import { base, bnb, createGullyWallet, elysium, embeddedChains, ethereum, gullyChains, gullyChainTestnet, robinhood } from '../src/index'
import { ConnectButton, GullyProvider } from '../src/react/index'

describe('SSR', () => {
  it('imports and renders with no window', () => {
    expect(typeof window).toBe('undefined')
    const html = renderToString(createElement(GullyProvider, { appName: 'T', children: createElement(ConnectButton) }))
    expect(html).toContain('Connect Gully Wallet')
  })
  it('state is signed out and browser calls fail with NO_BROWSER', async () => {
    const w = createGullyWallet({ appName: 'T' })
    expect(w.getState().connected).toBe(false)
    expect(() => w.getProvider()).toThrowError(/browser/)
    await expect(w.connect()).rejects.toMatchObject({ gullyCode: 'NO_BROWSER' })
  })
})

// The drift checks need the Gully ID server source next to this package (the gully-id repo). In the public SDK repo the
// server is not there, so they are skipped; the SSR checks above run everywhere.
const inRepo = existsSync(new URL('../../api/src/lib/wallet/walletChains.ts', import.meta.url))
const WALLET_CHAINS: any[] = inRepo ? (await import('../../api/src/lib/wallet/walletChains' as string)).WALLET_CHAINS : []

describe.skipIf(!inRepo)('drift against the Gully ID server', () => {
  const api = (p: string) => new URL(`../../api/src/${p}`, import.meta.url)
  it('provider core is the file behind /wallet.js', () => {
    const src = readFileSync(api('ui/static/wallet-sdk/gully-wallet.js'), 'utf8')
    expect(readFileSync(new URL('../src/core/gully-wallet.generated.js', import.meta.url), 'utf8')).toContain(src)
  })
  it('mark and icon are byte-identical', () => {
    expect(readFileSync(api('ui/sdk.ts'), 'utf8')).toContain(`var MARK_D = '${GULLY_ID_MARK_PATH}'`)
    expect(GULLY_WALLET_ICON).toBe(`data:image/png;base64,${readFileSync(api('ui/static/wallet-sdk/gully-wallet-96.png')).toString('base64')}`)
  })
  it('the provider server still has one signing backend, so only 485590 is claimed', () => {
    const svc = readFileSync(api('services/walletSdk.ts'), 'latin1')
    expect(svc).toContain('backends: new Map([[d.cfg.chain.id, new BundlerUserOpBackend(')
    expect(embeddedChains.map((c) => c.id)).toEqual([485590])
    expect(gullyChains.filter((c) => c.gully.embeddedProvider).map((c) => c.id)).toEqual([485590])
  })
  it('chain table matches the wallet: ids, names, explorers, public RPC, gas', () => {
    for (const c of [gullyChainTestnet, base, bnb, robinhood, elysium]) {
      const w = WALLET_CHAINS.find((x) => x.chainId === c.id)!
      expect(w.accountReady).toBe(true)
      expect(c.name).toBe(w.name)
      expect(c.nativeCurrency.symbol).toBe(w.native.symbol)
      expect(c.blockExplorers.default.url).toBe(w.explorer)
      expect(c.rpcUrls.default.http[0]).toBe(`https://rpc.gullyrpc.xyz/gullychain/evm/${c.id}`)
      expect(c.rpcUrls.default.http[1]).toBe(w.rpc[1])
      expect(c.gully.gas === 'sponsored').toBe(w.sponsored)
    }
    // Ethereum: Gully RPC's keyless project does not serve chain 1, so the package lists the wallet's public endpoints
    const eth = WALLET_CHAINS.find((x) => x.chainId === 1)!
    expect(eth.accountReady).toBe(true)
    expect(ethereum.name).toBe(eth.name)
    expect(ethereum.blockExplorers.default.url).toBe(eth.explorer)
    expect([...ethereum.rpcUrls.default.http]).toEqual(eth.rpc.slice(1))
    expect((ethereum.gully.gas as string) === 'sponsored').toBe(eth.sponsored)
    expect(gullyChains.map((c) => c.id)).toEqual([8453, 56, 4663, 99901, 1, 485590])
    expect(gullyChains.some((c) => (c.id as number) === 6714)).toBe(false)
  })
})
