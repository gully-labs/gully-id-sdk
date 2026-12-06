/**
 * @gullylabs/id : the Gully ID client for web apps. No dependencies; uses fetch and the WebAuthn browser API.
 *
 *   const id = new GullyId({ baseUrl: 'https://gullyid.xyz' })
 *   const { token, user } = await id.signInWithPasskey()          // or id.emailStart(email) + id.emailVerify(email, code)
 *   id.setToken(token)                                            // bearer token for /v1/me/* calls
 *
 * The SDK never sees a private key: passkeys stay in the authenticator, Gully ID keeps public keys. To SIGN for the
 * user's smart account the app uses the passkey directly (a WebAuthn validator on the account); Gully ID only tells it
 * which account and public key belong to a credential (`lookupPasskey`).
 *
 * "Sign in with Gully" (OIDC) for a product with its own backend: `oidc.authorizeUrl` + `oidc.exchangeCode` (PKCE).
 */

export { GULLY_ID_CHAINS, GULLY_ID_TEST_NETWORKS, gullyIdChain } from './chains.js'
export type { GullyIdChain, GullyIdEvmChain, GullyIdSolanaChain } from './chains.js'

/** The hosted browser SDK and Wallet SDK this package was released with (pinned URLs; SRI in README and the manifests). */
export const HOSTED = {
  sdk: { version: '1.10.0', url: 'https://gullyid.xyz/sdk/v1.10.0.js', manifest: 'https://gullyid.xyz/sdk/manifest.json' },
  walletSdk: { version: '1.2.0', url: 'https://gullyid.xyz/wallet-sdk/v1.2.0.js', manifest: 'https://gullyid.xyz/wallet-sdk/manifest.json' },
} as const

export interface GullyIdOptions {
  /** https://gullyid.xyz */
  baseUrl: string
  /** existing session token (gid_...) */
  token?: string
  fetch?: typeof fetch
  /** 'web' (30 days) or 'app' (90 days) session; passkey sessions only */
  sessionKind?: 'web' | 'app'
  clientLabel?: string
}

export interface PasskeyInfo {
  credentialId: string
  label: string
  rpId: string
  publicKey: { x: string; y: string }
  idHash: string
  role: 'root' | 'device' | 'guardian'
  account: { chainId: number; address: string } | null
  permissionId: string | null
  onchainVerified: boolean
  backedUp: boolean | null
  createdAt: string
  lastUsedAt: string | null
}
export interface UserSummary {
  id: string
  emails: { email: string; verified: boolean }[]
  accounts: { chainId: number; address: string; kind: string; rootCredentialId: string | null; gullyRecovery: boolean }[]
  passkeys: PasskeyInfo[]
  pendingRecoveries: { id: string; account: string; status: string; executeAfter: string; device: string }[]
}
export interface SessionResult {
  token: string
  sessionId: string
  expiresAt: string
  amr: string[]
  user: UserSummary
}
export interface RegistrationResult {
  userId: string
  passkey: PasskeyInfo
  account: { chainId: number; address: string }
  /** set when the new passkey must be installed on chain by an existing signer (then call verifyPasskeyOnChain) */
  install: { permissionId: string } | null
  created: boolean
  session: Omit<SessionResult, 'user'> | null
  user: UserSummary
}
export interface GuardianInstall {
  account: string
  chainId: number
  guardian: string
  permissionId: string
  validationNonce: number
  /** two calls from the account to itself; send them in one user operation signed by a passkey */
  calls: { to: string; value: string; data: string }[]
  delayHours: number
}
export interface Discovery {
  issuer: string | null
  api: string
  webauthn: { rpId: string; rpName: string; acceptedRpIds?: string[] }
  /** the account home chain the server signs on for passkey accounts */
  chain: { id: number; rpcUrl: string; rpcUrls?: string[] }
  accounts: { kind: string; entryPoint: string; contracts: Record<string, string> }
  recovery: { enabled: boolean; delayHours: number; emailMinAgeHours: number }
  socialProviders: string[]
  /** which sign-in methods are switched on (booleans only); the full list with labels and icons is `methods()` */
  methods?: Record<string, boolean>
  /** URL of `GET /v1/auth/methods` */
  signinOptions?: string
  /** the hosted browser SDK (`<gully-id-button>`): current version, pinned URL and manifest with SRI hashes */
  sdkCurrent?: { version: string; url: string; pinned: string; manifest: string; element: string }
}

// ---------- sign-in options (GET /v1/auth/methods) ----------

export type SignInMethodId = 'google' | 'apple' | 'x' | 'facebook' | 'telegram' | 'email' | 'wallet' | 'solana' | 'passkey' | (string & {})
export interface SignInMethod {
  id: SignInMethodId
  /** 'social' (familiar choices) or 'crypto' (for crypto users) */
  group: 'social' | 'crypto'
  /** the button text, e.g. "Continue with Google" */
  label: string
  hint?: string
  /** false = show it as "Coming soon" (its keys are not set on Gully ID yet), never hide it silently */
  enabled: boolean
  /** the official mark, light and dark ground (older field; prefer `icon`) */
  mark?: { light: string; dark: string }
  /** the sign-in icon kit tile: draw it byte-identical at `size` inside a `tile` px square */
  icon?: { id: string; kind: 'button' | 'mark'; size: [number, number]; tile: number; light: string; dark: string }
}
export interface SignInMethods {
  /** "Your account is a Gully ID: works across kre8, Swoop, Pay and more." */
  line: string
  methods: SignInMethod[]
}

// ---------- the shared profile (GET/PATCH /v1/me/profile, GET /v1/profile/:address) ----------

export interface ProfileLink {
  url: string
  label: string | null
  host: string
  network: string | null
  /** true only when the link points to an account the person proved with a verified connection */
  verified: boolean
}
export interface PublicProfile {
  address: string
  /** false when the address is not a Gully ID profile wallet (then only the .gully name and identicon are filled) */
  gullyId: boolean
  /** what to show: displayName, else gullyName, else the short address */
  name: string
  displayName: string | null
  gullyName: string | null
  bio: string | null
  links: ProfileLink[]
  /** kind: 'upload' | 'name' | 'identicon'. Never letter initials. */
  avatar: { url: string; url64: string; kind: 'upload' | 'name' | 'identicon' }
  badges: string[]
  trustLevel: string
  connections: { provider: string; handle: string }[]
  updatedAt: string | null
}
export interface Profile extends PublicProfile {
  sub: string
  upload: { status: 'live' | 'checking' | 'none'; url?: string | null }
  avatarChoice: 'auto' | 'upload' | 'name' | 'identicon'
  limits: { displayName: number; bio: number; bioLines: number; links: number; linkUrl: number; linkLabel: number }
  /** where the person claims a .gully name (a wallet transaction on gullyid.xyz) */
  nameUrl: string
}
/** Send only the fields that change. `null` or `""` clears displayName / bio; `[]` or `null` clears links. */
export interface ProfilePatch {
  displayName?: string | null
  bio?: string | null
  links?: (string | { url: string; label?: string | null })[] | null
  avatar?: 'auto' | 'upload' | 'name' | 'identicon' | null
}

// ---------- connected apps (GET /v1/me/connected-apps) ----------

export interface AppIcon {
  url: string
  /** true = the app's official kit icon; false = the Gully ID mark as a fallback */
  official: boolean
  alt: string
}
export interface ConnectedWalletApp {
  origin: string
  name: string
  icon: AppIcon | string | null
  brand: Record<string, unknown> | null
  chainId: number
  account: string
  permissions: string[]
  limitCents: number | null
  spentTodayCents: number
  oneTap: unknown
  oneTapLimitCents: number | null
  opsToday: number
  maxOpsPerDay: number
  onChainDailyCap: boolean
  sessionKeyValidUntil: string | null
  connectedAt: string
  lastUsedAt: string | null
  review: 'gully' | 'reviewed' | 'not_reviewed' | 'suspended'
}
export interface ConnectedSignInApp {
  clientId: string
  name: string
  scopes: string[]
  firstParty: boolean
  icon: AppIcon
}
export interface PendingRemoval {
  id: string
  origin: string
  reason: string
  status: 'pending_on_chain' | 'sending' | 'revoked_on_chain' | 'not_on_chain'
  validUntil: string
  userOpHash: string | null
}
export interface ConnectedApps {
  /** apps connected to the Gully ID wallet (they may ask the wallet to sign) */
  apps: ConnectedWalletApp[]
  /** apps the person signed in to with Gully ID (OIDC consent) */
  signIns: ConnectedSignInApp[]
  uninstalls: PendingRemoval[]
  pendingOnChain: number
  /** set when a one-tap key still has to be removed on chain with the passkey: send the person to `url` */
  finishOnChain: { url: string; label: string } | null
  reviewedOnly: boolean
}
export type RevokeAppRequest = { kind: 'wallet'; origin: string } | { kind: 'sign_in'; clientId: string }

// ---------- the wallet chip (GET /v1/wallet/chip) ----------

/** The USD total of the person's own Gully ID wallet on the production chains. No asset list. */
export interface WalletChip {
  address: string
  /** null when nothing in the wallet could be priced: show "unpriced", never $0 */
  totalUsd: number | null
  unpriced: number
  /** chains that did not answer */
  unreadable: number
  updatedAt: string
}

export class GullyIdError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly body: Record<string, unknown> = {},
  ) {
    super(message)
    this.name = 'GullyIdError'
  }
}

// ---------- WebAuthn JSON helpers (polyfill the *FromJSON / toJSON methods older browsers lack) ----------

const b64u = (buf: ArrayBuffer | Uint8Array): string => {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]!)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const unb64u = (s: string): ArrayBuffer => {
  s = s.replace(/-/g, '+').replace(/_/g, '/')
  while (s.length % 4) s += '='
  const b = atob(s)
  const u = new Uint8Array(b.length)
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i)
  return u.buffer
}

type AnyJson = Record<string, any>
export function parseCreationOptions(o: AnyJson): PublicKeyCredentialCreationOptions {
  const PKC = (globalThis as any).PublicKeyCredential
  if (PKC?.parseCreationOptionsFromJSON) return PKC.parseCreationOptionsFromJSON(o)
  return {
    ...o,
    challenge: unb64u(o.challenge),
    user: { ...o.user, id: unb64u(o.user.id) },
    excludeCredentials: (o.excludeCredentials ?? []).map((c: AnyJson) => ({ ...c, id: unb64u(c.id) })),
  } as PublicKeyCredentialCreationOptions
}
export function parseRequestOptions(o: AnyJson): PublicKeyCredentialRequestOptions {
  const PKC = (globalThis as any).PublicKeyCredential
  if (PKC?.parseRequestOptionsFromJSON) return PKC.parseRequestOptionsFromJSON(o)
  return { ...o, challenge: unb64u(o.challenge), allowCredentials: (o.allowCredentials ?? []).map((c: AnyJson) => ({ ...c, id: unb64u(c.id) })) } as PublicKeyCredentialRequestOptions
}
export function credentialToJSON(c: PublicKeyCredential): AnyJson {
  const anyC = c as any
  if (typeof anyC.toJSON === 'function') {
    try {
      return anyC.toJSON()
    } catch {
      /* fall through */
    }
  }
  const r = c.response as any
  const out: AnyJson = {
    id: c.id,
    rawId: b64u(c.rawId),
    type: c.type,
    clientExtensionResults: c.getClientExtensionResults?.() ?? {},
    authenticatorAttachment: (c as any).authenticatorAttachment ?? undefined,
    response: { clientDataJSON: b64u(r.clientDataJSON) },
  }
  if (r.attestationObject) {
    out.response.attestationObject = b64u(r.attestationObject)
    out.response.transports = r.getTransports?.() ?? []
  } else {
    out.response.authenticatorData = b64u(r.authenticatorData)
    out.response.signature = b64u(r.signature)
    if (r.userHandle) out.response.userHandle = b64u(r.userHandle)
  }
  return out
}

export const passkeysSupported = (): boolean => typeof navigator !== 'undefined' && !!(globalThis as any).PublicKeyCredential && !!navigator.credentials?.create

// ---------- client ----------

export class GullyId {
  private token: string | undefined
  private readonly base: string
  private readonly f: typeof fetch
  private readonly sessionKind: 'web' | 'app'
  private readonly clientLabel: string | undefined

  constructor(o: GullyIdOptions) {
    this.base = o.baseUrl.replace(/\/$/, '')
    this.token = o.token
    this.f = o.fetch ?? fetch.bind(globalThis)
    this.sessionKind = o.sessionKind ?? 'web'
    this.clientLabel = o.clientLabel
  }

  setToken(token: string | undefined) {
    this.token = token
  }
  getToken() {
    return this.token
  }

  async request<T = AnyJson>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown, raw?: { body: Blob | ArrayBuffer | Uint8Array; contentType: string }): Promise<T> {
    const headers: Record<string, string> = {}
    if (raw) headers['content-type'] = raw.contentType
    else if (body !== undefined) headers['content-type'] = 'application/json'
    if (this.token) headers.authorization = `Bearer ${this.token}`
    const payload = raw ? (raw.body as BodyInit) : body === undefined ? undefined : JSON.stringify(body)
    const res = await this.f(`${this.base}${path}`, { method, headers, body: payload, credentials: 'omit' })
    const text = await res.text()
    let json: AnyJson = {}
    try {
      json = text ? JSON.parse(text) : {}
    } catch {
      /* non-json */
    }
    if (!res.ok) throw new GullyIdError(res.status, (json.code as string) ?? 'http_error', (json.message as string) ?? `HTTP ${res.status}`, json)
    return json as T
  }
  private sessionOpts() {
    return { sessionKind: this.sessionKind, clientLabel: this.clientLabel }
  }

  discovery() {
    return this.request<Discovery>('GET', '/.well-known/gully-id.json')
  }

  /** Public: every sign-in option with its label, on/off state and official icon. Show a switched-off one as "Coming soon". */
  methods() {
    return this.request<SignInMethods>('GET', '/v1/auth/methods')
  }

  // --- the shared profile (one profile on Gully ID, every app reads and edits the same one) ---

  /** The signed-in person's profile. Needs a Gully ID session or a first-party Gully app token. */
  profile() {
    return this.request<Profile>('GET', '/v1/me/profile')
  }
  /** Change only the fields you send. Errors carry a plain `message` you can show as is (e.g. `invalid_display_name`). */
  updateProfile(patch: ProfilePatch) {
    return this.request<Profile>('PATCH', '/v1/me/profile', patch)
  }
  /** Upload a picture (JPEG, PNG, WebP or GIF, max 5 MB). It is checked before it goes live; meanwhile the identicon shows. */
  uploadAvatar(image: Blob | ArrayBuffer | Uint8Array, contentType?: string) {
    const type = contentType ?? (typeof Blob !== 'undefined' && image instanceof Blob ? image.type : '')
    if (!type) throw new GullyIdError(0, 'config', 'uploadAvatar needs the image content type (image/png, image/jpeg, image/webp or image/gif).')
    return this.request<Profile>('POST', '/v1/me/profile/avatar', undefined, { body: image, contentType: type })
  }
  removeAvatar() {
    return this.request<Profile>('DELETE', '/v1/me/profile/avatar')
  }
  /** Public: anyone's profile by wallet address (no auth, cacheable 60 s). Render every text as text, never as HTML. */
  publicProfile(address: string) {
    return this.request<PublicProfile>('GET', `/v1/profile/${encodeURIComponent(address)}`)
  }
  /** The default avatar of an address (an SVG pattern; never letter initials). */
  identiconUrl(address: string) {
    return `${this.base}/v1/identicon/${encodeURIComponent(address.toLowerCase())}.svg`
  }

  // --- connected apps ---

  /** Apps connected to the wallet and apps the person signed in to. Needs a Gully ID session token (`gid_`). */
  connectedApps() {
    return this.request<ConnectedApps>('GET', '/v1/me/connected-apps')
  }
  /** Disconnect a wallet app (by origin) or withdraw a sign-in consent (by client id). */
  revokeApp(r: RevokeAppRequest) {
    return this.request<{ kind: 'wallet' | 'sign_in'; revoked: boolean; finishOnChain?: { url: string; label: string } | null }>('POST', '/v1/me/connected-apps/revoke', r)
  }

  // --- wallet chip ---

  /** The USD total of the person's Gully ID wallet (production chains), for a header chip. */
  walletChip() {
    return this.request<WalletChip>('GET', '/v1/wallet/chip')
  }

  // --- passkey sign-in / sign-up ---

  /** Sign in with any Gully passkey on this device. Handles the "second signature" step for never-used passkeys. */
  async signInWithPasskey(): Promise<SessionResult & { claimed: boolean; passkey: PasskeyInfo }> {
    const o = await this.request<{ options: AnyJson }>('POST', '/v1/auth/passkey/options', {})
    const cred = await navigator.credentials.get({ publicKey: parseRequestOptions(o.options) })
    if (!cred) throw new GullyIdError(0, 'cancelled', 'No passkey was chosen.')
    try {
      return await this.finishSignIn(credentialToJSON(cred as PublicKeyCredential))
    } catch (e) {
      if (!(e instanceof GullyIdError) || e.code !== 'second_signature_required') throw e
      const cred2 = await navigator.credentials.get({ publicKey: parseRequestOptions(e.body.options as AnyJson) })
      if (!cred2) throw new GullyIdError(0, 'cancelled', 'No passkey was chosen.')
      return this.finishSignIn(credentialToJSON(cred2 as PublicKeyCredential))
    }
  }
  private async finishSignIn(credential: AnyJson) {
    const r = await this.request<SessionResult & { claimed: boolean; passkey: PasskeyInfo }>('POST', '/v1/auth/passkey/verify', { credential, ...this.sessionOpts() })
    this.token = r.token
    return r
  }

  /** Create a passkey. Signed out: a new Gully ID + account (root passkey). Signed in: an extra device for the user's account. */
  async createPasskey(label = 'Passkey'): Promise<RegistrationResult> {
    const o = await this.request<{ options: AnyJson }>('POST', '/v1/passkeys/registration/options', { label })
    const cred = await navigator.credentials.create({ publicKey: parseCreationOptions(o.options) })
    if (!cred) throw new GullyIdError(0, 'cancelled', 'No passkey was created.')
    const r = await this.request<RegistrationResult>('POST', '/v1/passkeys/registration/verify', { credential: credentialToJSON(cred as PublicKeyCredential), label, ...this.sessionOpts() })
    if (r.session) this.token = r.session.token
    return r
  }

  /** Directory: public key, account and role for a credential id (no auth; rate limited). */
  lookupPasskey(credentialId: string) {
    return this.request<Pick<PasskeyInfo, 'credentialId' | 'rpId' | 'publicKey' | 'idHash' | 'role' | 'account' | 'permissionId'>>('GET', `/v1/passkeys/${encodeURIComponent(credentialId)}`)
  }
  /** After the app installed a device passkey on chain. */
  verifyPasskeyOnChain(credentialId: string) {
    return this.request<PasskeyInfo>('POST', `/v1/me/passkeys/${encodeURIComponent(credentialId)}/verify-onchain`, {})
  }
  removePasskey(credentialId: string) {
    return this.request('DELETE', `/v1/me/passkeys/${encodeURIComponent(credentialId)}`)
  }

  // --- email ---

  emailStart(email: string) {
    return this.request<{ sent: true }>('POST', '/v1/auth/email/start', { email })
  }
  async emailVerify(email: string, code: string): Promise<SessionResult & { created: boolean }> {
    const r = await this.request<SessionResult & { created: boolean }>('POST', '/v1/auth/email/verify', { email, code, ...this.sessionOpts() })
    this.token = r.token
    return r
  }
  addEmailStart(email: string) {
    return this.request<{ sent: true }>('POST', '/v1/me/emails', { email })
  }
  addEmailVerify(email: string, code: string) {
    return this.request<{ user: UserSummary }>('POST', '/v1/me/emails/verify', { email, code })
  }

  // --- session ---

  me() {
    return this.request<{ session: { id: string; kind: string; amr: string[]; via: 'gid' | 'oauth' }; user: UserSummary }>('GET', '/v1/me')
  }
  sessions() {
    return this.request<{ sessions: { id: string; kind: string; amr: string[]; client_label: string | null; created_at: string; last_seen_at: string; expires_at: string; current: boolean }[] }>('GET', '/v1/me/sessions')
  }
  revokeSession(id: string | 'all') {
    return this.request('DELETE', `/v1/me/sessions/${id}`)
  }
  async signOut() {
    try {
      await this.request('POST', '/v1/auth/logout', {})
    } finally {
      this.token = undefined
    }
  }

  // --- recovery ---

  /** Step 1 of turning on Gully recovery: what to install on chain (send `calls` as one user operation with a passkey). */
  guardianInstall(account: string) {
    return this.request<GuardianInstall>('GET', `/v1/recovery/guardian?account=${account}`)
  }
  /** Step 2: after the install landed. */
  guardianConfirm(account: string) {
    return this.request<{ account: string; guardian: string; enabled: true }>('POST', '/v1/recovery/guardian/confirm', { account })
  }
  recoveryStart(email: string) {
    return this.request<{ sent: true }>('POST', '/v1/recovery/start', { email })
  }
  recoveryVerify(email: string, code: string) {
    return this.request<{ ticket: string; accounts: string[]; registration: { challengeId: string; options: AnyJson }; delayHours: number }>('POST', '/v1/recovery/verify', { email, code })
  }
  /** Creates the new passkey on this device and files the delayed recovery. */
  async recoveryRequest(v: { ticket: string; registration: { options: AnyJson } }, account: string, label = 'Recovered device') {
    const cred = await navigator.credentials.create({ publicKey: parseCreationOptions(v.registration.options) })
    if (!cred) throw new GullyIdError(0, 'cancelled', 'No passkey was created.')
    return this.request<{ id: string; account: string; status: 'pending'; executeAfter: string; credentialId: string }>('POST', '/v1/recovery/request', {
      ticket: v.ticket,
      account,
      credential: credentialToJSON(cred as PublicKeyCredential),
      label,
    })
  }
  recoveryStatus(id: string) {
    return this.request<{ id: string; status: string; account: string; executeAfter: string; txHash: string | null; error: string | null }>('GET', `/v1/recovery/${id}`)
  }
  recoveryCancel(idOrToken: { id: string } | { token: string }) {
    return this.request<{ id: string; status: 'cancelled' }>('POST', '/v1/recovery/cancel', idOrToken)
  }
}

// ---------- Sign in with Gully (OIDC authorization code + PKCE, for products with a backend or a public client) ----------

export interface OidcConfig {
  /** https://gullyid.xyz (Hydra's public URL = the issuer) */
  issuer: string
  clientId: string
  redirectUri: string
  scopes?: string[]
}

const randomString = (bytes = 32) => b64u(crypto.getRandomValues(new Uint8Array(bytes)))
async function s256(input: string) {
  return b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input)))
}

export const oidc = {
  /** Build the authorization URL. Keep `state` and `verifier` (sessionStorage) for the callback. */
  async authorizeUrl(c: OidcConfig, extra: Record<string, string> = {}) {
    const state = randomString(16)
    const nonce = randomString(16)
    const verifier = randomString(32)
    const u = new URL(`${c.issuer.replace(/\/$/, '')}/oauth2/auth`)
    u.search = new URLSearchParams({
      response_type: 'code',
      client_id: c.clientId,
      redirect_uri: c.redirectUri,
      scope: (c.scopes ?? ['openid', 'email', 'gully.account']).join(' '),
      state,
      nonce,
      code_challenge: await s256(verifier),
      code_challenge_method: 'S256',
      ...extra,
    }).toString()
    return { url: u.toString(), state, nonce, verifier }
  },
  /** Exchange the code (public client: no secret; confidential clients do this on their backend with client_secret). */
  async exchangeCode(c: OidcConfig, code: string, verifier: string, clientSecret?: string, f: typeof fetch = fetch) {
    const body = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: c.redirectUri, client_id: c.clientId, code_verifier: verifier })
    const headers: Record<string, string> = { 'content-type': 'application/x-www-form-urlencoded' }
    if (clientSecret) headers.authorization = `Basic ${btoa(`${encodeURIComponent(c.clientId)}:${encodeURIComponent(clientSecret)}`)}`
    const res = await f(`${c.issuer.replace(/\/$/, '')}/oauth2/token`, { method: 'POST', headers, body })
    const json = (await res.json()) as { access_token: string; id_token?: string; refresh_token?: string; expires_in: number; scope: string; error?: string; error_description?: string }
    if (!res.ok) throw new GullyIdError(res.status, json.error ?? 'token_error', json.error_description ?? 'token exchange failed', json as AnyJson)
    return json
  },
  /** Decode (NOT verify) an id_token payload for display. Verify on a backend with the issuer's JWKS (/.well-known/jwks.json). */
  decodeIdToken(idToken: string): AnyJson {
    const part = idToken.split('.')[1] ?? ''
    return JSON.parse(new TextDecoder().decode(unb64u(part)))
  },
  userinfoUrl: (issuer: string) => `${issuer.replace(/\/$/, '')}/userinfo`,
  /**
   * Backend: who is this token's user? Calls `/v1/profile?client_id=<yours>`, so Gully ID itself refuses a token that
   * was issued to another app (401 `audience_mismatch`), then checks `client` again here.
   * `allowGullyIdSession`: also accept direct Gully ID sessions (`gid_` tokens, SDK passkey mode; `client` is null).
   */
  async fetchProfile(issuer: string, accessToken: string, o: { clientId: string; allowGullyIdSession?: boolean; fetch?: typeof fetch }): Promise<AnyJson> {
    if (!o?.clientId) throw new GullyIdError(0, 'config', 'fetchProfile needs your clientId')
    const f = o.fetch ?? fetch
    const res = await f(`${issuer.replace(/\/$/, '')}/v1/profile?client_id=${encodeURIComponent(o.clientId)}`, { headers: { authorization: `Bearer ${accessToken}`, accept: 'application/json' } })
    const json = (await res.json().catch(() => ({}))) as AnyJson
    if (!res.ok) throw new GullyIdError(res.status, String(json.code ?? `http_${res.status}`), String(json.message ?? `HTTP ${res.status}`), json)
    assertClient(json, o.clientId, { allowGullyIdSession: o.allowGullyIdSession })
    return json
  },
}

/**
 * Throws 401 `audience_mismatch` unless a `/v1/profile` answer belongs to `clientId`. `client` is null for direct
 * Gully ID sessions: refused unless `allowGullyIdSession` (you deliberately support SDK passkey mode).
 */
export function assertClient(profile: { client?: unknown }, clientId: string, o: { allowGullyIdSession?: boolean } = {}): void {
  const c = profile?.client ?? null
  if (c === clientId) return
  if (c === null && o.allowGullyIdSession) return
  throw new GullyIdError(401, 'audience_mismatch', c === null ? 'This is a Gully ID session token, not a token issued to this app.' : 'This token was issued to another app.', { client: c as never })
}
