# Changelog

## 0.2.0 - 2026-12-06

- Provider core = the hosted Wallet SDK 1.2.0 (https://gullyid.xyz/wallet-sdk/v1.2.0.js).
- `ethereum` chain definition (read-only; Gully RPC keyless does not serve chain 1, so the public endpoints are listed).
- `gullyChains` lists the production chains first, the test network last.
- Drift tests against the Gully ID server run only inside the gully-id repo and are skipped elsewhere.

## 0.1.0

First release: typed provider, chain definitions, stable error codes, React components, wagmi connector, RainbowKit entry.
