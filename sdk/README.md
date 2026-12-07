# @gullylabs/id

The Gully ID client for web apps and servers. Gully ID (https://gullyid.xyz) is the one sign-in across every Gully product: passkeys, email, wallets, Solana and the familiar social choices, with one shared profile and one smart-account wallet address on every supported chain.

This package gives you a typed client for the Gully ID API and helpers for "Sign in with Gully" (standard OpenID Connect with PKCE). No runtime dependencies; runs in browsers, Node 20+, Bun, Deno and edge runtimes.

Developer docs: https://gullyid.xyz/developers

## Chains

The Gully ID wallet lives on these production chains (`GULLY_ID_CHAINS`):

| Chain | Id | Gas |
|---|---|---|
| Base | 8453 | paid by the account in ETH |
| BNB Chain | 56 | paid in BNB |
| Robinhood Chain | 4663 | paid in ETH |
| Kinetiq Elysium | 99901 | paid in HYPE |
| Ethereum | 1 | paid in ETH (higher fees) |
| Solana | mainnet | read-only from Gully ID: balances and Receive for a linked Solana wallet; that wallet signs every Send |

The same EVM account address works on every EVM chain above.

## 5-minute quickstart

```sh
npm install @gullylabs/id
```

1. Create an app in the Gully ID console (https://gullyid.xyz/developers/console): a **public** client for browser or mobile code (PKCE, no secret), or a **confidential** client for a server. Redirect URIs must be `https` and match exactly (`http` only for `localhost`).

2. Send the user to Gully ID:

```ts
import { oidc } from '@gullylabs/id'

const cfg = { issuer: 'https://gullyid.xyz', clientId: 'your-client-id', redirectUri: 'https://yourapp.example/callback' }
const { url, state, verifier } = await oidc.authorizeUrl(cfg) // default scopes: openid email gully.account
sessionStorage.setItem('gid', JSON.stringify({ state, verifier }))
location.assign(url)
```

To open Gully ID on one sign-in option, pass it: `oidc.authorizeUrl(cfg, { gully_method: 'google' })`.

3. On the callback, exchange the code and read the claims:

```ts
const q = new URLSearchParams(location.search)
const { state, verifier } = JSON.parse(sessionStorage.getItem('gid')!)
if (q.get('state') !== state) throw new Error('state mismatch')
const tokens = await oidc.exchangeCode(cfg, q.get('code')!, verifier) // public client; a server passes its clientSecret as the 4th argument
const claims = oidc.decodeIdToken(tokens.id_token!) // display only: verify on a backend with the issuer's JWKS
```

On a backend, `oidc.fetchProfile(issuer, accessToken, { clientId })` reads the user and refuses a token issued to another app.

## Sign-in options

```ts
import { GullyId } from '@gullylabs/id'

const id = new GullyId({ baseUrl: 'https://gullyid.xyz' })
const { line, methods } = await id.methods() // public, no token
for (const m of methods) console.log(m.group, m.label, m.enabled ? 'on' : 'Coming soon', m.icon?.dark)
```

The options: Google, Apple, X, Facebook, Telegram, email, Connect wallet, Sign in with Solana and Passkey. An option whose keys are not set yet comes back with `enabled: false`: show it as "Coming soon". Draw `icon.light` / `icon.dark` as they are (official marks, unchanged).

## The shared profile

One profile per person on Gully ID: display name, bio, links, picture and the primary .gully name. Every Gully app reads and edits the same one.

```ts
const me = await id.profile() // Gully ID session or a first-party app token
await id.updateProfile({ displayName: 'Maya Beats', links: ['https://x.com/mayabeats'] }) // only what changes
await id.uploadAvatar(file) // a File or Blob (JPEG, PNG, WebP, GIF, max 5 MB); it is checked before it goes live
const anyone = await id.publicProfile('0x1234...') // public, no token
```

Render every text with textContent (never as HTML) and add `https://gullyid.xyz` to your CSP `img-src`. A refused change throws a `GullyIdError` whose `message` you can show as is. The default picture is an identicon (`id.identiconUrl(address)`), never letter initials.

## Connected apps and the wallet chip

```ts
const { apps, signIns } = await id.connectedApps()
await id.revokeApp({ kind: 'wallet', origin: 'https://app.example' }) // or { kind: 'sign_in', clientId }
const chip = await id.walletChip() // { address, totalUsd, unpriced, unreadable }; totalUsd null = nothing priced
```

## Direct client (passkeys, email, account directory)

```ts
import { GullyId, passkeysSupported } from '@gullylabs/id'

const id = new GullyId({ baseUrl: 'https://gullyid.xyz' })
if (passkeysSupported()) {
  const { token } = await id.signInWithPasskey()
  id.setToken(token) // bearer token for /v1/me/* calls
}
// or by email: await id.emailStart(email); await id.emailVerify(email, code)
```

The SDK never sees a private key: passkeys stay in the authenticator and Gully ID keeps public keys.

## No build step: the hosted scripts

The same sign-in as a drop-in element, and the Gully Wallet provider, are served by Gully ID. Pin the version with its SRI hash:

```html
<script src="https://gullyid.xyz/sdk/v1.10.0.js" integrity="sha384-cpKM2MarEQTLqRDtK7jbAfuVttSX+CFIgH1t7EjLSszf6VMLYVsQSYq3n9RqBeym" crossorigin="anonymous"></script>
<gully-id-signin></gully-id-signin>

<script src="https://gullyid.xyz/wallet-sdk/v1.2.0.js" integrity="sha384-3j+CDnZWyh8RcCwBdFlC6r+KDlUyrX8G8YvVolkGhUeKPiS+auUCebR+rlyP+BOU" crossorigin="anonymous"></script>
```

Every version and its hash: https://gullyid.xyz/sdk/manifest.json and https://gullyid.xyz/wallet-sdk/manifest.json. The Wallet SDK package `@gullylabs/wallet` is prepared for npm but not published yet.

## Errors

Every API failure is a `GullyIdError` with `status`, `code` and `message` from the server.

## Test networks

`GULLY_ID_TEST_NETWORKS` lists Gully Chain Testnet (485590) and Solana devnet. The Gully ID wallet shows them only when a testnet app opened it; they are never shown on gullyid.xyz by default.

## Links

- Developer docs: https://gullyid.xyz/developers
- API reference: https://gullyid.xyz/developers/api

MIT. Built and run by [Gully Labs](https://gullylabs.xyz).
