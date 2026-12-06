import { embeddedChains, gullyChainTestnet, gullyRpcUrl, isEmbeddedChain } from './chains'
import { GULLY_WALLET_ICON } from './core/assets.generated'
import { gullyWalletFactory } from './core/gully-wallet.generated.js'
import { GullyWalletError, toGullyWalletError } from './errors'

export type Address = `0x${string}`
export type Hex = `0x${string}`

export interface Eip1193Provider {
  request(args: { method: string; params?: unknown }): Promise<any>
  on(event: string, listener: (...args: any[]) => void): unknown
  removeListener(event: string, listener: (...args: any[]) => void): unknown
}

export interface GullyWalletOptions {
  /** shown in the approval window */
  appName: string
  /** https or data: URL of your app icon */
  appIcon?: string
  /** announce through EIP-6963 and define window.gully (default true) */
  announce?: boolean
  /** Gully ID origin; only change this for a staging server */
  issuer?: string
}

export interface GullyWalletState {
  address: Address | null
  chainId: number | null
  connected: boolean
  profile: unknown
}

export type GullyCall = { to: Address; value?: bigint | Hex; data?: Hex }
export type GullyIntent = 'tip' | 'send' | 'unlock' | 'renew' | 'swap' | 'action'
export interface GullyCallsStatus {
  id: string
  chainId: number
  status: 'pending' | 'success' | 'failed'
  transactionHash: Hex | null
  receipts: unknown[]
}

export interface GullyWallet {
  /** the EIP-1193 provider; throws NO_BROWSER on the server */
  getProvider(): Eip1193Provider
  getState(): GullyWalletState
  subscribe(listener: (state: GullyWalletState) => void): () => void
  /** call from a click: browsers only allow the approval window during a user gesture */
  connect(): Promise<Address>
  disconnect(): Promise<void>
  switchChain(chainId: number): Promise<void>
  signMessage(message: string): Promise<Hex>
  signTypedData(typedData: unknown): Promise<Hex>
  sendTransaction(tx: GullyCall): Promise<Hex>
  sendCalls(calls: readonly GullyCall[], opts?: { intent?: GullyIntent }): Promise<{ id: string }>
  getCallsStatus(id: string): Promise<GullyCallsStatus>
  waitForCalls(id: string, opts?: { timeoutMs?: number; intervalMs?: number }): Promise<GullyCallsStatus>
}

const SIGNED_OUT: GullyWalletState = Object.freeze({ address: null, chainId: null, connected: false, profile: null })
const toHexValue = (v: bigint | Hex | undefined): Hex => (typeof v === 'bigint' ? `0x${v.toString(16)}` : (v ?? '0x0'))
const utf8Hex = (s: string): Hex => `0x${Array.from(new TextEncoder().encode(s), (b) => b.toString(16).padStart(2, '0')).join('')}`
const mapCall = (c: GullyCall) => ({ to: c.to, value: toHexValue(c.value), data: c.data ?? '0x' })

function browser(): (Window & { GullyWallet?: any }) | null {
  return typeof window === 'undefined' || typeof document === 'undefined' ? null : (window as never)
}

/** Safe to call during server rendering: nothing touches window until the first browser call. */
export function createGullyWallet(options: GullyWalletOptions): GullyWallet {
  let sdk: any = null
  let cachedState: GullyWalletState = SIGNED_OUT
  const listeners = new Set<(s: GullyWalletState) => void>()
  let wired = false

  const load = () => {
    if (sdk) return sdk
    const root = browser()
    if (!root) throw new GullyWalletError('NO_BROWSER', 'Gully Wallet needs a browser. Call it from a client component or an event handler.')
    // one wallet per page: reuse the hosted script if the page also loads wallet.js
    const hosted = root.GullyWallet
    sdk =
      hosted ??
      gullyWalletFactory(root, {
        issuer: options.issuer ?? 'https://gullyid.xyz',
        chains: embeddedChains.map((c) => ({
          id: c.id,
          name: c.name,
          rpcUrl: gullyRpcUrl(c.id),
          explorerUrl: c.blockExplorers.default.url,
          stables: [{ address: '0x65ba03c6fa90ed549f465d4c8f2e784d6eeb7e76', symbol: 'USDC.e', decimals: 6 }],
        })),
        icon: GULLY_WALLET_ICON,
      })
    if (!hosted && options.announce !== false) {
      root.GullyWallet = sdk
      sdk.install()
    }
    sdk.provider({ appName: options.appName, appIcon: options.appIcon })
    return sdk
  }

  const provider = (): Eip1193Provider => load().provider()

  const readState = (): GullyWalletState => {
    if (!browser()) return SIGNED_OUT
    const s = load().state()
    if (s.address !== cachedState.address || s.chainId !== cachedState.chainId || s.connected !== cachedState.connected || s.profile !== cachedState.profile)
      cachedState = { address: s.address, chainId: s.chainId, connected: s.connected, profile: s.profile }
    return cachedState
  }

  const notify = () => {
    const s = readState()
    listeners.forEach((l) => l(s))
  }

  const wire = () => {
    if (wired) return
    wired = true
    const p = provider()
    p.on('accountsChanged', notify)
    p.on('chainChanged', notify)
    p.on('disconnect', notify)
  }

  // synchronous up to provider.request(): the approval window must open inside the user's click
  const rpc = <T>(method: string, params?: unknown): Promise<T> => {
    try {
      return provider()
        .request({ method, params })
        .catch((e: unknown) => {
          throw toGullyWalletError(e)
        })
    } catch (e) {
      return Promise.reject(toGullyWalletError(e))
    }
  }

  const getCallsStatus = async (id: string): Promise<GullyCallsStatus> => {
    const s = await rpc<{ id: string; chainId: Hex; status: number; receipts?: { transactionHash?: Hex }[] }>('wallet_getCallsStatus', [id])
    return {
      id: s.id,
      chainId: parseInt(s.chainId, 16),
      status: s.status === 200 ? 'success' : s.status >= 400 ? 'failed' : 'pending',
      transactionHash: s.receipts?.[0]?.transactionHash ?? null,
      receipts: s.receipts ?? [],
    }
  }

  return {
    getProvider: provider,
    getState: readState,
    subscribe(listener) {
      listeners.add(listener)
      if (browser()) wire()
      return () => void listeners.delete(listener)
    },
    async connect() {
      const pending = rpc<Address[]>('eth_requestAccounts')
      if (browser()) wire()
      const accounts = await pending
      const first = accounts[0]
      if (!first) throw new GullyWalletError('NOT_CONNECTED', 'No account was returned.')
      notify()
      return first
    },
    async disconnect() {
      await load().disconnect()
      notify()
    },
    async switchChain(chainId) {
      if (!isEmbeddedChain(chainId))
        throw new GullyWalletError('UNSUPPORTED_CHAIN', `Gully Wallet can sign on ${gullyChainTestnet.name} (${gullyChainTestnet.id}) from an app today, not on chain ${chainId}.`)
      await rpc('wallet_switchEthereumChain', [{ chainId: `0x${chainId.toString(16)}` }])
    },
    signMessage(message) {
      const address = readState().address
      if (!address) return Promise.reject(new GullyWalletError('NOT_CONNECTED', 'Connect Gully Wallet first.'))
      return rpc<Hex>('personal_sign', [utf8Hex(message), address])
    },
    signTypedData(typedData) {
      const address = readState().address
      if (!address) return Promise.reject(new GullyWalletError('NOT_CONNECTED', 'Connect Gully Wallet first.'))
      return rpc<Hex>('eth_signTypedData_v4', [address, typeof typedData === 'string' ? typedData : JSON.stringify(typedData, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))])
    },
    sendTransaction(tx) {
      return rpc<Hex>('eth_sendTransaction', [mapCall(tx)])
    },
    sendCalls(calls, opts) {
      return rpc<{ id: string }>('wallet_sendCalls', [{ version: '2.0.0', calls: calls.map(mapCall), ...(opts?.intent ? { capabilities: { gully: { intent: opts.intent } } } : {}) }])
    },
    getCallsStatus,
    async waitForCalls(id, opts) {
      const deadline = Date.now() + (opts?.timeoutMs ?? 120_000)
      const every = opts?.intervalMs ?? 1500
      for (;;) {
        const s = await getCallsStatus(id)
        if (s.status !== 'pending') return s
        if (Date.now() > deadline) throw new GullyWalletError('TIMEOUT', 'The batch is still pending. Check it again with getCallsStatus.')
        await new Promise((r) => setTimeout(r, every))
      }
    },
  }
}
