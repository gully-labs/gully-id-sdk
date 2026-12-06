/**
 * The chains a Gully ID wallet lives on in production (gullyid.xyz shows these to everyone).
 *
 * One smart-account address on every EVM chain below (canonical Kernel 3.3 stack). Solana is read-only from Gully ID:
 * balances and Receive for the user's linked Solana wallet, and Send signed by that wallet itself (Gully ID holds no
 * Solana key).
 *
 * Test networks (Gully Chain Testnet 485590, Solana devnet) are not listed here: the Gully ID wallet shows them only when a
 * testnet app opened it. They are in `GULLY_ID_TEST_NETWORKS` for developers who build against them.
 */
export interface GullyIdEvmChain {
  family: 'evm'
  id: number
  key: string
  name: string
  native: { symbol: string; decimals: 18 }
  explorer: string
  /** read and send from the Gully ID wallet app (gullyid.xyz); the account pays gas in the native coin */
  gas: 'user-pays' | 'sponsored'
  /** one line on what differs on this chain, or null */
  note: string | null
}

export interface GullyIdSolanaChain {
  family: 'solana'
  id: 'solana'
  cluster: 'mainnet-beta' | 'devnet'
  name: string
  native: { symbol: 'SOL'; decimals: 9 }
  explorer: string
  readOnly: true
  note: string
}

export type GullyIdChain = GullyIdEvmChain | GullyIdSolanaChain

export const GULLY_ID_CHAINS: readonly GullyIdChain[] = [
  { family: 'evm', id: 8453, key: 'base', name: 'Base', native: { symbol: 'ETH', decimals: 18 }, explorer: 'https://basescan.org', gas: 'user-pays', note: null },
  { family: 'evm', id: 56, key: 'bnb', name: 'BNB Chain', native: { symbol: 'BNB', decimals: 18 }, explorer: 'https://bscscan.com', gas: 'user-pays', note: null },
  { family: 'evm', id: 4663, key: 'robinhood', name: 'Robinhood Chain', native: { symbol: 'ETH', decimals: 18 }, explorer: 'https://robinhoodchain.blockscout.com', gas: 'user-pays', note: null },
  { family: 'evm', id: 99901, key: 'elysium', name: 'Kinetiq Elysium', native: { symbol: 'HYPE', decimals: 18 }, explorer: 'https://elysium.kinetiq.xyz/explorer', gas: 'user-pays', note: null },
  { family: 'evm', id: 1, key: 'ethereum', name: 'Ethereum', native: { symbol: 'ETH', decimals: 18 }, explorer: 'https://etherscan.io', gas: 'user-pays', note: 'Ethereum network fees are higher than on Base or BNB Chain.' },
  {
    family: 'solana',
    id: 'solana',
    cluster: 'mainnet-beta',
    name: 'Solana',
    native: { symbol: 'SOL', decimals: 9 },
    explorer: 'https://solscan.io',
    readOnly: true,
    note: 'Read-only from Gully ID: balances and Receive for a linked Solana wallet; that wallet signs every Send.',
  },
] as const

/**
 * Test networks. The Gully ID wallet shows them only in a tab a testnet app opened (for example testnet.kre8.fun or
 * app.gullychain.xyz). Never shown on gullyid.xyz by default.
 */
export const GULLY_ID_TEST_NETWORKS: readonly GullyIdChain[] = [
  { family: 'evm', id: 485590, key: 'gullychain-testnet', name: 'Gully Chain Testnet', native: { symbol: 'ETH', decimals: 18 }, explorer: 'https://testnet.gullyscan.xyz', gas: 'sponsored', note: 'Test network: only for testnet apps.' },
  {
    family: 'solana',
    id: 'solana',
    cluster: 'devnet',
    name: 'Solana Devnet',
    native: { symbol: 'SOL', decimals: 9 },
    explorer: 'https://solscan.io/?cluster=devnet',
    readOnly: true,
    note: 'Test network: only for testnet apps.',
  },
] as const

/** a production EVM chain by id, or undefined */
export const gullyIdChain = (id: number): GullyIdEvmChain | undefined =>
  GULLY_ID_CHAINS.find((c): c is GullyIdEvmChain => c.family === 'evm' && c.id === id)
