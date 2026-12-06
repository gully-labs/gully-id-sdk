import { describe, expect, it } from 'vitest'
import { GullyId, GullyIdError, assertClient, credentialToJSON, oidc, parseCreationOptions, parseRequestOptions } from '../src/index.js'

const fake = (routes: Record<string, (init: RequestInit) => { status?: number; body: unknown }>) =>
  (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url)
    const key = Object.keys(routes).find((k) => u.endsWith(k))
    if (!key) return new Response(JSON.stringify({ code: 'not_found', message: u }), { status: 404 })
    const r = routes[key]!(init ?? {})
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200 })
  }) as typeof fetch

describe('GullyId client', () => {
  it('sends bearer tokens, parses errors', async () => {
    let auth = ''
    const id = new GullyId({
      baseUrl: 'https://id.test/',
      token: 'gid_abc',
      fetch: fake({
        '/v1/me': (init) => {
          auth = (init.headers as Record<string, string>).authorization
          return { body: { session: { id: 's' }, user: { id: 'u' } } }
        },
        '/v1/auth/email/start': () => ({ status: 429, body: { code: 'rate_limited', message: 'slow down' } }),
      }),
    })
    const me = await id.me()
    expect(me.user.id).toBe('u')
    expect(auth).toBe('Bearer gid_abc')
    await expect(id.emailStart('a@b.co')).rejects.toMatchObject({ status: 429, code: 'rate_limited' } satisfies Partial<GullyIdError>)
  })
  it('email verify stores the token', async () => {
    const id = new GullyId({ baseUrl: 'https://id.test', fetch: fake({ '/v1/auth/email/verify': () => ({ body: { token: 'gid_new', user: {} } }) }) })
    await id.emailVerify('a@b.co', '123456')
    expect(id.getToken()).toBe('gid_new')
  })
  it('webauthn json helpers round trip without the browser polyfills', () => {
    const c = parseCreationOptions({ challenge: 'AAEC', rp: { id: 'x' }, user: { id: 'dXNlcg', name: 'n', displayName: 'n' }, pubKeyCredParams: [], excludeCredentials: [{ id: 'AQID', type: 'public-key' }] })
    expect(new Uint8Array(c.challenge as ArrayBuffer)).toEqual(new Uint8Array([0, 1, 2]))
    expect(new TextDecoder().decode(c.user.id as ArrayBuffer)).toBe('user')
    const r = parseRequestOptions({ challenge: 'AAEC', allowCredentials: [{ id: 'AQID', type: 'public-key' }] })
    expect(new Uint8Array(r.allowCredentials![0]!.id as ArrayBuffer)).toEqual(new Uint8Array([1, 2, 3]))
    const json = credentialToJSON({
      id: 'AQID',
      rawId: new Uint8Array([1, 2, 3]).buffer,
      type: 'public-key',
      getClientExtensionResults: () => ({}),
      response: { clientDataJSON: new Uint8Array([4]).buffer, authenticatorData: new Uint8Array([5]).buffer, signature: new Uint8Array([6]).buffer, userHandle: null },
    } as unknown as PublicKeyCredential)
    expect(json.response.signature).toBe('Bg')
    expect(json.rawId).toBe('AQID')
  })
  it('oidc authorize url carries PKCE and state', async () => {
    const { url, state, verifier } = await oidc.authorizeUrl({ issuer: 'https://id.test/', clientId: 'street', redirectUri: 'https://app/cb' })
    const u = new URL(url)
    expect(u.pathname).toBe('/oauth2/auth')
    expect(u.searchParams.get('state')).toBe(state)
    expect(u.searchParams.get('code_challenge_method')).toBe('S256')
    expect(u.searchParams.get('scope')).toBe('openid email gully.account')
    expect(verifier.length).toBeGreaterThan(40)
    const payload = Buffer.from(JSON.stringify({ sub: 'u1', gully_account: { address: '0x1' } })).toString('base64url')
    expect(oidc.decodeIdToken(`h.${payload}.s`).sub).toBe('u1')
  })
})

describe('audience binding (M-5)', () => {
  it('fetchProfile names the client and refuses a token of another app', async () => {
    const urls: string[] = []
    const f = (async (url: string | URL | Request) => {
      urls.push(String(url))
      const want = new URL(String(url)).searchParams.get('client_id')
      if (want !== 'app-a') return new Response(JSON.stringify({ code: 'audience_mismatch', message: 'This token was issued to another app.' }), { status: 401 })
      return new Response(JSON.stringify({ sub: 'u1', client: 'app-a' }), { status: 200 })
    }) as typeof fetch
    expect(await oidc.fetchProfile('https://id.test/', 'at', { clientId: 'app-a', fetch: f })).toMatchObject({ sub: 'u1' })
    expect(urls[0]).toBe('https://id.test/v1/profile?client_id=app-a')
    await expect(oidc.fetchProfile('https://id.test', 'at', { clientId: 'app-b', fetch: f })).rejects.toMatchObject({ status: 401, code: 'audience_mismatch' })
  })
  it('fetchProfile double-checks client even if an older server ignored client_id', async () => {
    const f = (async () => new Response(JSON.stringify({ sub: 'u1', client: 'other' }), { status: 200 })) as unknown as typeof fetch
    await expect(oidc.fetchProfile('https://id.test', 'at', { clientId: 'app-a', fetch: f })).rejects.toMatchObject({ code: 'audience_mismatch' })
  })
  it('assertClient: null client (gid_ session) only with allowGullyIdSession', () => {
    expect(() => assertClient({ client: 'a' }, 'a')).not.toThrow()
    expect(() => assertClient({ client: 'b' }, 'a')).toThrow(GullyIdError)
    expect(() => assertClient({ client: null }, 'a')).toThrow(/session/)
    expect(() => assertClient({ client: null }, 'a', { allowGullyIdSession: true })).not.toThrow()
    expect(() => assertClient({}, 'a')).toThrow()
  })
})
