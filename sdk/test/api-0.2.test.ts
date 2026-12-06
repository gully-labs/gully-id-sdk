import { describe, expect, it } from 'vitest'
import { GULLY_ID_CHAINS, GULLY_ID_TEST_NETWORKS, GullyId, gullyIdChain } from '../src/index.js'

type Seen = { url: string; method: string; headers: Record<string, string>; body: unknown }
const recorder = (answer: (s: Seen) => { status?: number; body: unknown }) => {
  const seen: Seen[] = []
  const f = (async (url: string | URL | Request, init?: RequestInit) => {
    const s: Seen = { url: String(url), method: init?.method ?? 'GET', headers: (init?.headers ?? {}) as Record<string, string>, body: init?.body }
    seen.push(s)
    const a = answer(s)
    return new Response(JSON.stringify(a.body), { status: a.status ?? 200 })
  }) as typeof fetch
  return { seen, f }
}

describe('sign-in methods', () => {
  it('reads GET /v1/auth/methods without a token', async () => {
    const r = recorder(() => ({ body: { line: 'Your account is a Gully ID', methods: [{ id: 'facebook', group: 'social', label: 'Continue with Facebook', enabled: false }] } }))
    const id = new GullyId({ baseUrl: 'https://id.test', fetch: r.f })
    const m = await id.methods()
    expect(r.seen[0]!.url).toBe('https://id.test/v1/auth/methods')
    expect(r.seen[0]!.headers.authorization).toBeUndefined()
    expect(m.methods[0]!.enabled).toBe(false)
  })
})

describe('profile', () => {
  it('PATCH sends only the fields given, as JSON with the bearer token', async () => {
    const r = recorder(() => ({ body: { name: 'Maya', displayName: 'Maya' } }))
    const id = new GullyId({ baseUrl: 'https://id.test/', token: 'gid_x', fetch: r.f })
    const p = await id.updateProfile({ displayName: 'Maya' })
    expect(p.name).toBe('Maya')
    expect(r.seen[0]!.method).toBe('PATCH')
    expect(r.seen[0]!.url).toBe('https://id.test/v1/me/profile')
    expect(r.seen[0]!.headers.authorization).toBe('Bearer gid_x')
    expect(r.seen[0]!.headers['content-type']).toBe('application/json')
    expect(JSON.parse(String(r.seen[0]!.body))).toEqual({ displayName: 'Maya' })
  })
  it('server refusals come back with the plain message', async () => {
    const r = recorder(() => ({ status: 400, body: { code: 'name_not_allowed', message: 'That name is not allowed.' } }))
    const id = new GullyId({ baseUrl: 'https://id.test', token: 'gid_x', fetch: r.f })
    await expect(id.updateProfile({ displayName: 'Gully Labs' })).rejects.toMatchObject({ status: 400, code: 'name_not_allowed', message: 'That name is not allowed.' })
  })
  it('avatar upload sends the raw bytes with their type', async () => {
    const r = recorder(() => ({ body: { upload: { status: 'checking' } } }))
    const id = new GullyId({ baseUrl: 'https://id.test', token: 'gid_x', fetch: r.f })
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47])
    await id.uploadAvatar(bytes, 'image/png')
    expect(r.seen[0]!.method).toBe('POST')
    expect(r.seen[0]!.url).toBe('https://id.test/v1/me/profile/avatar')
    expect(r.seen[0]!.headers['content-type']).toBe('image/png')
    expect(r.seen[0]!.body).toBe(bytes)
    expect(() => id.uploadAvatar(bytes)).toThrow(/content type/)
    await id.removeAvatar()
    expect(r.seen[1]!.method).toBe('DELETE')
  })
  it('public profile and identicon URLs', async () => {
    const r = recorder(() => ({ body: { address: '0xAb', gullyId: false, name: '0xAb', avatar: { kind: 'identicon' } } }))
    const id = new GullyId({ baseUrl: 'https://id.test', fetch: r.f })
    const p = await id.publicProfile('0xAb')
    expect(r.seen[0]!.url).toBe('https://id.test/v1/profile/0xAb')
    expect(p.avatar.kind).toBe('identicon')
    expect(id.identiconUrl('0xAB')).toBe('https://id.test/v1/identicon/0xab.svg')
  })
})

describe('connected apps and wallet chip', () => {
  it('lists, revokes by origin or client id, reads the chip', async () => {
    const r = recorder((s) => ({ body: s.url.endsWith('/v1/wallet/chip') ? { address: '0x1', totalUsd: null, unpriced: 2, unreadable: 0, updatedAt: 'x' } : { apps: [], signIns: [], uninstalls: [], pendingOnChain: 0, finishOnChain: null, reviewedOnly: false, kind: 'wallet', revoked: true } }))
    const id = new GullyId({ baseUrl: 'https://id.test', token: 'gid_x', fetch: r.f })
    expect((await id.connectedApps()).apps).toEqual([])
    await id.revokeApp({ kind: 'wallet', origin: 'https://app.example' })
    await id.revokeApp({ kind: 'sign_in', clientId: 'my-app' })
    expect(r.seen[1]!.url).toBe('https://id.test/v1/me/connected-apps/revoke')
    expect(JSON.parse(String(r.seen[1]!.body))).toEqual({ kind: 'wallet', origin: 'https://app.example' })
    expect(JSON.parse(String(r.seen[2]!.body))).toEqual({ kind: 'sign_in', clientId: 'my-app' })
    const chip = await id.walletChip()
    expect(chip.totalUsd).toBeNull()
    expect(chip.unpriced).toBe(2)
  })
})

describe('chains', () => {
  it('production list = Base, BNB, Robinhood, Elysium, Ethereum, Solana; no test network in it', () => {
    expect(GULLY_ID_CHAINS.map((c) => c.id)).toEqual([8453, 56, 4663, 99901, 1, 'solana'])
    expect(GULLY_ID_CHAINS.some((c) => c.name.toLowerCase().includes('test') || (c.family === 'solana' && c.cluster !== 'mainnet-beta'))).toBe(false)
    expect(GULLY_ID_TEST_NETWORKS.map((c) => c.id)).toEqual([485590, 'solana'])
    expect(gullyIdChain(99901)?.native.symbol).toBe('HYPE')
    expect(gullyIdChain(485590)).toBeUndefined()
  })
})
