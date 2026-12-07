# Gully ID SDKs

Source of the Gully ID packages on npm. MIT.

| Package | Folder | What it is |
|---|---|---|
| [`@gullylabs/id`](sdk) | `sdk/` | Typed Gully ID client: sign-in options, passkey and email sign-in, the shared profile, connected apps, the wallet chip and Sign in with Gully (OpenID Connect + PKCE). No runtime dependencies. |
| [`@gullylabs/wallet`](wallet) | `wallet/` | Gully Wallet for web apps: an EIP-1193 provider with EIP-6963 discovery, React components, a wagmi connector and a RainbowKit entry. |
| [`create-gully-app`](create-gully-app) | `create-gully-app/` | A Next.js or Vite starter with Gully Wallet sign-in, a send and a batched approve + swap. |

## Quick start

```sh
npm i @gullylabs/id        # 0.1.0 on npm today
```

No build step: add the hosted SDK with its pinned URL and SRI hash from [gullyid.xyz/sdk/manifest.json](https://gullyid.xyz/sdk/manifest.json), then draw the sign-in entry with `GullyID.renderSignIn(element)`. Step by step: [Sign in with Gully](https://gullyid.xyz/developers/sign-in-with-gully?utm_source=github&utm_medium=readme&utm_campaign=gully-id-sdk).

Try it: [gullyid.xyz](https://gullyid.xyz/login?utm_source=github&utm_medium=readme&utm_campaign=gully-id-sdk). Star the repo and follow [@Gully_Labs on X](https://x.com/Gully_Labs) for releases.

Developer docs: https://gullyid.xyz/developers

## Build and test

Each folder is its own package (Node 20 or newer):

```sh
cd sdk && npm ci && npm run typecheck && npm test && npm run build
cd wallet && npm install && npm run typecheck && npm test && npm run build
cd create-gully-app && npm test
```

Some tests compare the packages with the Gully ID server code; that code is not in this repository, so those tests are skipped here.

## Hosted scripts

No build step: the sign-in SDK and the Wallet SDK are also served by Gully ID with pinned versions and SRI hashes, listed in https://gullyid.xyz/sdk/manifest.json and https://gullyid.xyz/wallet-sdk/manifest.json.

## Security

Report a vulnerability privately to team@gullylabs.xyz. Never open a public issue for one.

Built and run by [Gully Labs](https://gullylabs.xyz).
