import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { createGullyWallet, type Address, type GullyCall, type GullyCallsStatus, type GullyIntent, type GullyWallet, type GullyWalletOptions, type GullyWalletState } from '../client'
import { GULLY_ID_MARK_PATH } from '../core/assets.generated'
import { isUserRejection, toGullyWalletError, type GullyWalletError } from '../errors'

const Ctx = createContext<GullyWallet | null>(null)
const SERVER: GullyWalletState = Object.freeze({ address: null, chainId: null, connected: false, profile: null })

export function GullyProvider({ children, wallet, ...options }: GullyWalletOptions & { children: ReactNode; wallet?: GullyWallet }) {
  const ref = useRef<GullyWallet | null>(wallet ?? null)
  if (!ref.current) ref.current = createGullyWallet(options)
  return <Ctx.Provider value={ref.current}>{children}</Ctx.Provider>
}

function useWallet(): GullyWallet {
  const w = useContext(Ctx)
  if (!w) throw new Error('Wrap your app in <GullyProvider appName="...">.')
  return w
}

export function useGullyWallet() {
  const wallet = useWallet()
  const state = useSyncExternalStore(wallet.subscribe, wallet.getState, () => SERVER)
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState<GullyWalletError | null>(null)
  const connect = useCallback(async (): Promise<Address | null> => {
    setError(null)
    setConnecting(true)
    try {
      return await wallet.connect()
    } catch (e) {
      const err = toGullyWalletError(e)
      if (!isUserRejection(err)) setError(err)
      return null
    } finally {
      setConnecting(false)
    }
  }, [wallet])
  const disconnect = useCallback(() => wallet.disconnect(), [wallet])
  return { ...state, connecting, error, connect, disconnect, wallet }
}

export type SendCallsStatus = 'idle' | 'approving' | 'pending' | 'success' | 'failed'

export function useSendCalls() {
  const wallet = useWallet()
  const [status, setStatus] = useState<SendCallsStatus>('idle')
  const [id, setId] = useState<string | null>(null)
  const [result, setResult] = useState<GullyCallsStatus | null>(null)
  const [error, setError] = useState<GullyWalletError | null>(null)
  const run = useRef(0)
  useEffect(
    () => () => {
      run.current++
    },
    [],
  )
  const reset = useCallback(() => {
    run.current++
    setStatus('idle')
    setId(null)
    setResult(null)
    setError(null)
  }, [])
  const sendCalls = useCallback(
    async (calls: readonly GullyCall[], opts?: { intent?: GullyIntent }) => {
      const mine = ++run.current
      setStatus('approving')
      setError(null)
      setResult(null)
      try {
        const sent = await wallet.sendCalls(calls, opts)
        if (mine !== run.current) return null
        setId(sent.id)
        setStatus('pending')
        const done = await wallet.waitForCalls(sent.id)
        if (mine !== run.current) return done
        setResult(done)
        setStatus(done.status === 'success' ? 'success' : 'failed')
        return done
      } catch (e) {
        const err = toGullyWalletError(e)
        if (mine === run.current) {
          setError(err)
          setStatus(isUserRejection(err) ? 'idle' : 'failed')
        }
        return null
      }
    },
    [wallet],
  )
  return { sendCalls, status, id, result, error, reset, busy: status === 'approving' || status === 'pending' }
}

const noSub = () => () => {}
function useDark(theme: 'light' | 'dark' | 'auto') {
  const subscribe = useCallback((f: () => void) => {
    if (typeof window.matchMedia !== 'function') return noSub()
    const m = window.matchMedia('(prefers-color-scheme: dark)')
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  const system = useSyncExternalStore(
    subscribe,
    () => (typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)').matches : true),
    () => true,
  )
  return theme === 'auto' ? system : theme === 'dark'
}

export const shortAddress = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`

const DARK = { bg: '#05080D', line: '#22344F', text: '#FDFDFD', mark: '#00F7FC' }
const LIGHT = { bg: '#FFFFFF', line: '#D5D9E0', text: '#0B0D12', mark: '#0096A0' }

export function ConnectButton({ theme = 'auto', label = 'Connect Gully Wallet', className, style }: { theme?: 'light' | 'dark' | 'auto'; label?: string; className?: string; style?: CSSProperties }) {
  const { address, connecting, connect, disconnect, error } = useGullyWallet()
  const c = useDark(theme) ? DARK : LIGHT
  const css: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    padding: '0 18px',
    borderRadius: 999,
    border: `1px solid ${c.line}`,
    background: c.bg,
    color: c.text,
    font: '600 15px/1 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
    cursor: connecting ? 'progress' : 'pointer',
    boxSizing: 'border-box',
    ...style,
  }
  return (
    <button
      type="button"
      className={className}
      style={css}
      disabled={connecting}
      aria-busy={connecting}
      title={error?.message}
      aria-label={address ? `Disconnect ${address}` : label}
      onClick={() => void (address ? disconnect() : connect())}
    >
      <svg viewBox="0 0 418.33 491.14" width={17} height={20} aria-hidden="true" focusable="false" style={{ flex: 'none' }}>
        <path d={GULLY_ID_MARK_PATH} fill={c.mark} />
      </svg>
      <span>{address ? shortAddress(address) : connecting ? 'Waiting for approval…' : label}</span>
    </button>
  )
}

export type { GullyWalletState } from '../client'
