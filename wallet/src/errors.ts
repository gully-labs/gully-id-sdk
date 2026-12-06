/** Stable error codes. `code` stays the numeric EIP-1193 / JSON-RPC code so viem, wagmi and ethers keep working. */
export const GullyErrorCode = {
  USER_REJECTED: 'USER_REJECTED',
  POPUP_BLOCKED: 'POPUP_BLOCKED',
  WINDOW_CLOSED: 'WINDOW_CLOSED',
  REQUEST_PENDING: 'REQUEST_PENDING',
  NOT_CONNECTED: 'NOT_CONNECTED',
  UNSUPPORTED_METHOD: 'UNSUPPORTED_METHOD',
  DISCONNECTED: 'DISCONNECTED',
  WRONG_CHAIN: 'WRONG_CHAIN',
  UNSUPPORTED_CHAIN: 'UNSUPPORTED_CHAIN',
  INVALID_REQUEST: 'INVALID_REQUEST',
  INVALID_PARAMS: 'INVALID_PARAMS',
  TIMEOUT: 'TIMEOUT',
  NO_BROWSER: 'NO_BROWSER',
  INTERNAL: 'INTERNAL',
} as const
export type GullyErrorCode = (typeof GullyErrorCode)[keyof typeof GullyErrorCode]

const BY_RPC: Record<number, GullyErrorCode> = {
  4001: 'USER_REJECTED',
  4100: 'NOT_CONNECTED',
  4200: 'UNSUPPORTED_METHOD',
  4900: 'DISCONNECTED',
  4901: 'WRONG_CHAIN',
  4902: 'UNSUPPORTED_CHAIN',
  [-32002]: 'REQUEST_PENDING',
  [-32600]: 'INVALID_REQUEST',
  [-32602]: 'INVALID_PARAMS',
  [-32603]: 'INTERNAL',
}
const RPC_FOR: Partial<Record<GullyErrorCode, number>> = { POPUP_BLOCKED: 4001, WINDOW_CLOSED: 4001, TIMEOUT: -32603, NO_BROWSER: -32603 }
for (const [k, v] of Object.entries(BY_RPC)) RPC_FOR[v] = Number(k)

export class GullyWalletError extends Error {
  override readonly name = 'GullyWalletError'
  /** numeric EIP-1193 / JSON-RPC code */
  readonly code: number
  /** stable string code: switch on this */
  readonly gullyCode: GullyErrorCode
  readonly data?: unknown
  constructor(gullyCode: GullyErrorCode, message: string, opts: { code?: number; data?: unknown; cause?: unknown } = {}) {
    super(message)
    this.gullyCode = gullyCode
    this.code = opts.code ?? RPC_FOR[gullyCode] ?? -32603
    if (opts.data !== undefined) this.data = opts.data
    if (opts.cause !== undefined) (this as { cause?: unknown }).cause = opts.cause
  }
}

export function toGullyWalletError(e: unknown): GullyWalletError {
  if (e instanceof GullyWalletError) return e
  const o = (e ?? {}) as { code?: unknown; message?: unknown; data?: unknown }
  const code = typeof o.code === 'number' ? o.code : -32603
  const message = typeof o.message === 'string' && o.message ? o.message : 'The wallet request failed.'
  let gullyCode: GullyErrorCode = BY_RPC[code] ?? 'INTERNAL'
  if (code === 4001 && /blocked/i.test(message)) gullyCode = 'POPUP_BLOCKED'
  else if (code === 4001 && /closed/i.test(message)) gullyCode = 'WINDOW_CLOSED'
  return new GullyWalletError(gullyCode, message, { code, data: o.data, cause: e })
}

/** the user said no or closed the window: not worth an error message */
export const isUserRejection = (e: unknown) => {
  const c = toGullyWalletError(e).gullyCode
  return c === 'USER_REJECTED' || c === 'WINDOW_CLOSED'
}
