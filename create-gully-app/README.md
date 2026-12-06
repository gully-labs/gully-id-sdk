# create-gully-app

Start a Gully Wallet app with passkey sign-in, a send and a batched approve + swap on Gully Chain Testnet (485590).

```sh
npm create gully-app@latest my-app            # Next.js
npm create gully-app@latest my-app -- --template vite
cd my-app && npm install && npm run dev
```

The starter runs on Gully Chain Testnet because that is where approvals from your own site are open today; it uses test funds only. The swap moves 0.01 test USDC.e to WETH in one approval. The app installs `@gullylabs/wallet` ^0.2.0. Guide: https://gullyid.xyz/developers/wallet-sdk
