// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createGullyWallet, GullyWalletError, gullyChainTestnet, isUserRejection, toGullyWalletError } from '../src/index'
import { ConnectButton, GullyProvider, useSendCalls } from '../src/react/index'
import { gullyWallet } from '../src/wagmi'
import { gullyRainbowWallet } from '../src/rainbowkit'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
const ISSUER = 'https://gullyid.xyz'
const ACCOUNT = '0x5555555555555555555555555555555555555555'

/** a stand-in for the gullyid.xyz window: answers each request with `answer(method, params)` */
function stubPopup(answer: (m: string, p: any[]) => unknown) {
  const seen: { method: string; params: any[] }[] = []
  const open = vi.fn(() => {
    const win: any = {
      closed: false,
      postMessage(msg: any) {
        seen.push({ method: msg.method, params: msg.params })
        const out = answer(msg.method, msg.params)
        const data = out instanceof Error ? { type: 'gully-wallet:response', id: msg.id, error: { code: (out as any).code, message: out.message } } : { type: 'gully-wallet:response', id: msg.id, result: out }
        setTimeout(() => window.dispatchEvent(Object.assign(new MessageEvent('message', { data, origin: ISSUER }), {})) , 0)
      },
    }
    setTimeout(() => {
      const ev = new MessageEvent('message', { data: { type: 'gully-wallet:ready' }, origin: ISSUER, source: win as never })
      window.dispatchEvent(ev)
    }, 0)
    return win
  })
  ;(window as any).open = open
  return { open, seen }
}

// jsdom's MessageEvent refuses a fake source: route `source` through a getter
const RealMessageEvent = window.MessageEvent
let lastWin: unknown = null
class PatchedMessageEvent extends (RealMessageEvent as any) {
  constructor(type: string, init: any) {
    const { source, ...rest } = init ?? {}
    super(type, rest)
    if (source) lastWin = source
    Object.defineProperty(this, 'source', { get: () => lastWin })
  }
}
;(window as any).MessageEvent = PatchedMessageEvent
;(globalThis as any).MessageEvent = PatchedMessageEvent

beforeEach(() => {
  localStorage.clear()
  delete (window as any).GullyWallet
  delete (window as any).gully
})

const connectAnswer = (m: string) => (m === 'eth_requestAccounts' ? { accounts: [ACCOUNT], token: 'gwc_test', profile: null } : null)

describe('createGullyWallet', () => {
  it('connects through the approval window and reports state', async () => {
    const { open } = stubPopup(connectAnswer)
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"connected":true,"accounts":["' + ACCOUNT + '"]}')))
    const w = createGullyWallet({ appName: 'Test' })
    const states: unknown[] = []
    w.subscribe((s) => states.push(s.address))
    expect(await w.connect()).toBe(ACCOUNT)
    expect(open).toHaveBeenCalledTimes(1)
    expect(w.getState()).toMatchObject({ address: ACCOUNT, chainId: 485590, connected: true })
    expect(states).toContain(ACCOUNT)
  })

  it('opens the window synchronously inside the call (popup blockers)', () => {
    const { open } = stubPopup(connectAnswer)
    const w = createGullyWallet({ appName: 'Test' })
    void w.connect().catch(() => {})
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('announces through EIP-6963 once and reuses a hosted wallet.js', async () => {
    const seen: any[] = []
    window.addEventListener('eip6963:announceProvider', (e: any) => seen.push(e.detail.info.rdns))
    const w = createGullyWallet({ appName: 'A' })
    w.getProvider()
    expect(seen.at(-1)).toBe('xyz.gullyid.wallet')
    const again = createGullyWallet({ appName: 'B' })
    expect(again.getProvider()).toBe(w.getProvider())
  })

  it('refuses chains the embedded provider cannot sign on, with a stable code', async () => {
    const w = createGullyWallet({ appName: 'T' })
    await expect(w.switchChain(8453)).rejects.toMatchObject({ gullyCode: 'UNSUPPORTED_CHAIN', code: 4902 })
    await expect(w.switchChain(6714)).rejects.toBeInstanceOf(GullyWalletError)
    await expect(w.switchChain(gullyChainTestnet.id)).resolves.toBeUndefined()
  })

  it('hex-encodes personal_sign and needs a connection', async () => {
    const { seen } = stubPopup((m) => (m === 'eth_requestAccounts' ? connectAnswer(m) : '0xsig'))
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"connected":true,"accounts":["' + ACCOUNT + '"]}')))
    const w = createGullyWallet({ appName: 'T' })
    await expect(w.signMessage('hi')).rejects.toMatchObject({ gullyCode: 'NOT_CONNECTED' })
    await w.connect()
    expect(await w.signMessage('hi')).toBe('0xsig')
    expect(seen.at(-1)).toEqual({ method: 'personal_sign', params: ['0x6869', ACCOUNT] })
  })

  it('sends batches with hex values and the intent hint', async () => {
    const { seen } = stubPopup((m) => (m === 'eth_requestAccounts' ? connectAnswer(m) : { id: '0xabc' }))
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"connected":true,"accounts":["' + ACCOUNT + '"]}')))
    const w = createGullyWallet({ appName: 'T' })
    await w.connect()
    expect(await w.sendCalls([{ to: ACCOUNT, value: 5n }], { intent: 'tip' })).toEqual({ id: '0xabc' })
    const b = seen.at(-1)!.params[0]
    expect(b.calls[0]).toEqual({ to: ACCOUNT, value: '0x5', data: '0x' })
    expect(b.capabilities.gully.intent).toBe('tip')
  })
})

describe('errors', () => {
  it.each([
    [4001, 'no', 'USER_REJECTED'],
    [4001, 'The Gully Wallet window was blocked. Allow pop-ups', 'POPUP_BLOCKED'],
    [4001, 'The user closed the Gully Wallet window.', 'WINDOW_CLOSED'],
    [-32002, 'open', 'REQUEST_PENDING'],
    [4100, 'x', 'NOT_CONNECTED'],
    [4200, 'x', 'UNSUPPORTED_METHOD'],
    [4901, 'x', 'WRONG_CHAIN'],
    [4902, 'x', 'UNSUPPORTED_CHAIN'],
    [-32602, 'x', 'INVALID_PARAMS'],
    [-32603, 'x', 'INTERNAL'],
  ])('%s %s -> %s', (code, message, want) => {
    const e = toGullyWalletError({ code, message })
    expect(e.gullyCode).toBe(want)
    expect(e.code).toBe(code)
  })
  it('counts a closed window as a rejection', () => {
    expect(isUserRejection({ code: 4001, message: 'The user closed the Gully Wallet window.' })).toBe(true)
    expect(isUserRejection({ code: 4100, message: 'x' })).toBe(false)
  })
})

describe('wagmi connector', () => {
  const makeConfig = () => ({ chains: [gullyChainTestnet], emitter: { emit: vi.fn() } })
  it('has the EIP-6963 identity and answers both connect shapes', async () => {
    stubPopup(connectAnswer)
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"connected":true,"accounts":["' + ACCOUNT + '"]}')))
    const c: any = (gullyWallet({ appName: 'T' }) as any)(makeConfig())
    expect(c).toMatchObject({ id: 'xyz.gullyid.wallet', rdns: 'xyz.gullyid.wallet', type: 'injected' })
    expect(await c.connect()).toEqual({ accounts: [ACCOUNT], chainId: 485590 })
    expect((await c.connect({ withCapabilities: true })).accounts[0].address).toBe(ACCOUNT)
    await expect(c.switchChain({ chainId: 8453 })).rejects.toMatchObject({ gullyCode: 'UNSUPPORTED_CHAIN' })
  })
  it('RainbowKit entry merges the wallet details', () => {
    const entry = gullyRainbowWallet({ appName: 'T' })()
    const c: any = (entry.createConnector({ rkDetails: { id: 'gully-wallet' } }) as any)(makeConfig())
    expect(entry.installed).toBe(true)
    expect(c.rkDetails.id).toBe('gully-wallet')
    expect(c.rdns).toBe('xyz.gullyid.wallet')
  })
})

describe('React', () => {
  it('ConnectButton is 44 px, carries the mark and connects', async () => {
    stubPopup(connectAnswer)
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"connected":true,"accounts":["' + ACCOUNT + '"]}')))
    const el = document.createElement('div')
    document.body.appendChild(el)
    const root = createRoot(el)
    await act(async () => root.render(<GullyProvider appName="T"><ConnectButton theme="light" /></GullyProvider>))
    const b = el.querySelector('button')!
    expect(b.style.minHeight).toBe('44px')
    expect(el.querySelector('svg path')!.getAttribute('d')!.length).toBeGreaterThan(1000)
    await act(async () => {
      b.click()
      await new Promise((r) => setTimeout(r, 30))
    })
    expect(el.textContent).toContain('0x5555')
    await act(async () => root.unmount())
  })

  it('useSendCalls goes approving -> pending -> success', async () => {
    stubPopup((m) => (m === 'eth_requestAccounts' ? connectAnswer(m) : { id: '0xabc' }))
    vi.stubGlobal('fetch', vi.fn(async (u: string) => (String(u).includes('/v1/wallet/calls/') ? new Response(JSON.stringify({ id: '0xabc', chainId: 485590, status: 'success' })) : new Response('{"connected":true,"accounts":["' + ACCOUNT + '"]}'))))
    const w = createGullyWallet({ appName: 'T' })
    await w.connect()
    let api: ReturnType<typeof useSendCalls>
    const Probe = () => ((api = useSendCalls()), null)
    const el = document.createElement('div')
    const root = createRoot(el)
    await act(async () => root.render(<GullyProvider appName="T" wallet={w}><Probe /></GullyProvider>))
    await act(async () => {
      await api!.sendCalls([{ to: ACCOUNT }])
    })
    expect(api!.status).toBe('success')
    expect(api!.id).toBe('0xabc')
    await act(async () => root.unmount())
  })
})
