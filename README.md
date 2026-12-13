<!-- gully-header:start (generated: gully-labs/.github brand/readme, do not edit by hand) -->
<a href="https://gullyid.xyz">
  <picture>
    <source media="(prefers-color-scheme: dark) and (max-width: 600px)" srcset="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/banners/gully-id-sdk-dark-narrow.svg">
    <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/banners/gully-id-sdk-light-narrow.svg">
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/banners/gully-id-sdk-dark.svg">
    <img alt="Gully ID: gully-id-sdk. Sign in with Gully, in a few lines. The typed Gully ID client, Gully Wallet for web apps and a starter app. MIT." src="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/banners/gully-id-sdk-light.svg" width="100%">
  </picture>
</a>

<p align="center">
  <a href="https://gullyid.xyz"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/buttons/id/site-dark.svg"><img alt="Website: gullyid.xyz" src="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/buttons/id/site-light.svg" height="40"></picture></a>
  <a href="https://gullyid.xyz/developers"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/buttons/id/docs-dark.svg"><img alt="Gully ID developer docs" src="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/buttons/id/docs-light.svg" height="40"></picture></a>
  <a href="https://t.me/GullyIDBot"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/buttons/id/bot-dark.svg"><img alt="Gully ID bot on Telegram" src="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/buttons/id/bot-light.svg" height="40"></picture></a>
  <a href="https://github.com/gully-labs"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/buttons/id/github-dark.svg"><img alt="Gully Labs on GitHub" src="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/buttons/id/github-light.svg" height="40"></picture></a>
  <a href="https://www.npmjs.com/package/@gullylabs/id"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/buttons/id/npm-dark.svg"><img alt="@gullylabs/id on npm" src="https://raw.githubusercontent.com/gully-labs/.github/main/brand/readme/buttons/id/npm-light.svg" height="40"></picture></a>
</p>
<p align="center">
  <a href="https://www.npmjs.com/package/@gullylabs/id"><img alt="npm @gullylabs/id" src="https://img.shields.io/npm/v/%40gullylabs%2Fid?color=0096A0&label=npm%20%40gullylabs%2Fid"></a>
  <a href="https://github.com/gully-labs/gully-id-sdk/blob/HEAD/LICENSE"><img alt="Licence" src="https://img.shields.io/github/license/gully-labs/gully-id-sdk?color=0096A0"></a>
</p>

**What it is:** The source of the Gully ID packages: `@gullylabs/id` (sign-in client), `@gullylabs/wallet` and `create-gully-app`. MIT.  
**Install:** `npm i @gullylabs/id`  
**First call:** `GullyID.renderSignIn(element)`: draws the sign-in entry ([guide](https://gullyid.xyz/developers/sign-in-with-gully))

---
<!-- gully-header:end -->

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
