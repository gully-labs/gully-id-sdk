# @gullylabs/wallet

Gully Wallet for web apps: a typed EIP-1193 provider with EIP-6963 discovery. Users approve in a Gully ID window with a passkey; your app never sees a key.

```sh
npm install @gullylabs/wallet
```

```ts
import { createGullyWallet } from '@gullylabs/wallet'

const gully = createGullyWallet({ appName: 'My app' })
button.onclick = async () => console.log(await gully.connect())
```

React:

```tsx
import { GullyProvider, ConnectButton } from '@gullylabs/wallet/react'

<GullyProvider appName="My app"><ConnectButton /></GullyProvider>
```

| Entry | What it has |
|---|---|
| `@gullylabs/wallet` | `createGullyWallet`, chains, typed errors |
| `@gullylabs/wallet/chains` | chain definitions only (viem and wagmi shape) |
| `@gullylabs/wallet/react` | `GullyProvider`, `ConnectButton`, `useGullyWallet`, `useSendCalls` |
| `@gullylabs/wallet/wagmi` | `gullyWallet()` connector (wagmi 2 and 3) |
| `@gullylabs/wallet/rainbowkit` | `gullyRainbowWallet()` entry (RainbowKit 2.2) |

**Chains.** The Gully ID wallet lives on Base, BNB Chain, Robinhood Chain, Kinetiq Elysium and Ethereum: they are exported here (`base`, `bnb`, `robinhood`, `elysium`, `ethereum`) as read-only definitions in the viem and wagmi shape, and the person sends on them inside the Gully ID wallet at gullyid.xyz. Approvals from your own site on those mainnets are not open yet (`gully.embeddedProvider` is `false`).

**Building and testing.** From your app the provider signs on Gully Chain Testnet (`gullyChainTestnet`, 485590), a test network with test funds only. Anubis (6714) is not supported: the account contracts are not deployed there.

The same provider is served without a build step at `https://gullyid.xyz/wallet-sdk/v1.2.0.js` (SRI `sha384-3j+CDnZWyh8RcCwBdFlC6r+KDlUyrX8G8YvVolkGhUeKPiS+auUCebR+rlyP+BOU`, every version in https://gullyid.xyz/wallet-sdk/manifest.json). This package carries the 1.2.0 provider core.

Safe to import during server rendering: nothing touches `window` until the first browser call.

Guide, recipes, error codes and a live playground: https://gullyid.xyz/developers/wallet-sdk
