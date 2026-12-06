# Changelog

## 0.2.0 - 2026-12-06

- `methods()`: every sign-in option from `GET /v1/auth/methods` (Google, Apple, X, Facebook, Telegram, email, wallet, Solana, passkey) with its on/off state and official icon.
- The shared profile: `profile()`, `updateProfile()`, `uploadAvatar()`, `removeAvatar()`, `publicProfile()`, `identiconUrl()`.
- Connected apps: `connectedApps()`, `revokeApp()`. Wallet chip: `walletChip()`.
- `GULLY_ID_CHAINS` (production: Base, BNB Chain, Robinhood Chain, Kinetiq Elysium, Ethereum, Solana read-only) and `GULLY_ID_TEST_NETWORKS` (only for testnet apps).
- `HOSTED`: the browser SDK 1.10.0 and Wallet SDK 1.2.0 pinned URLs; README carries their SRI hashes.
- `request()` accepts `PATCH` and raw bodies. `Discovery` gains `methods`, `signinOptions`, `sdkCurrent`.
- Docs moved to https://gullyid.xyz/developers.

## 0.1.0 - 2026-11-11

- First public release of `@gullylabs/id` (previously the unpublished `@gully/id`): `GullyId` client (passkey and email sign-in, `/v1/me`, account directory, recovery), WebAuthn helpers and the `oidc` helpers for Sign in with Gully (authorization code + PKCE).
- ESM and CommonJS builds with TypeScript types. No runtime dependencies.
- Node 20 or newer.
