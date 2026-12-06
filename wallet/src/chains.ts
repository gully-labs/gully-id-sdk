/**
 * Chain definitions for Gully Wallet, in the shape viem and wagmi expect (no viem import needed).
 * RPC order: Gully RPC keyless first (25 req/s per visitor IP, cached), the chain's public endpoint second.
 *
 * The embedded provider (popup approvals from your app) signs on Gully Chain Testnet only. The other chains work inside the
 * Gully ID wallet app at gullyid.xyz; here they are read-only definitions, and `gully.embeddedProvider` says so.
 */
export interface GullyChainInfo {
  /** the embedded provider can connect, sign and send here */
  embeddedProvider: boolean
  /** the Gully ID wallet app (gullyid.xyz) can send and receive here */
  walletApp: boolean
  gas: 'sponsored' | 'user-pays'
  /** one line on what differs on this chain */
  note: string
}

export interface GullyChain {
  id: number
  name: string
  nativeCurrency: { name: string; symbol: string; decimals: 18 }
  rpcUrls: { default: { http: readonly [string, ...string[]] } }
  blockExplorers: { default: { name: string; url: string } }
  contracts?: { multicall3: { address: `0x${string}` } }
  testnet: boolean
  gully: GullyChainInfo
}

export const gullyRpcUrl = (chainId: number) => `https://rpc.gullyrpc.xyz/gullychain/evm/${chainId}`
const MULTICALL3 = { multicall3: { address: '0xcA11bde05977b3631167028862bE2a173976CA11' as const } }

export const gullyChainTestnet = {
  id: 485590,
  name: 'Gully Chain Testnet',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.gullyrpc.xyz/gullychain/evm/485590', 'https://testnet-rpc.gullychain.xyz'] } },
  blockExplorers: { default: { name: 'Gully Explorer', url: 'https://testnet.gullyscan.xyz' } },
  contracts: MULTICALL3,
  testnet: true,
  gully: { embeddedProvider: true, walletApp: true, gas: 'sponsored', note: 'Gas is covered by the Gully paymaster when the call qualifies.' },
} as const satisfies GullyChain

export const base = {
  id: 8453,
  name: 'Base',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.gullyrpc.xyz/gullychain/evm/8453', 'https://mainnet.base.org'] } },
  blockExplorers: { default: { name: 'BaseScan', url: 'https://basescan.org' } },
  contracts: MULTICALL3,
  testnet: false,
  gully: { embeddedProvider: false, walletApp: true, gas: 'user-pays', note: 'Read-only from your app. Sending happens in the Gully ID wallet; the account pays ETH.' },
} as const satisfies GullyChain

export const bnb = {
  id: 56,
  name: 'BNB Chain',
  nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.gullyrpc.xyz/gullychain/evm/56', 'https://bsc-rpc.publicnode.com'] } },
  blockExplorers: { default: { name: 'BscScan', url: 'https://bscscan.com' } },
  contracts: MULTICALL3,
  testnet: false,
  gully: { embeddedProvider: false, walletApp: true, gas: 'user-pays', note: 'Read-only from your app. Sending happens in the Gully ID wallet; the account pays BNB.' },
} as const satisfies GullyChain

export const robinhood = {
  id: 4663,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.gullyrpc.xyz/gullychain/evm/4663', 'https://rpc.mainnet.chain.robinhood.com'] } },
  blockExplorers: { default: { name: 'Robinhood Explorer', url: 'https://robinhoodchain.blockscout.com' } },
  testnet: false,
  gully: { embeddedProvider: false, walletApp: true, gas: 'user-pays', note: 'Read-only from your app. Sending happens in the Gully ID wallet; the account pays ETH.' },
} as const satisfies GullyChain

export const elysium = {
  id: 99901,
  name: 'Kinetiq Elysium',
  nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.gullyrpc.xyz/gullychain/evm/99901', 'https://rpc.elysium.kinetiq.xyz'] } },
  blockExplorers: { default: { name: 'Kinetiq Explorer', url: 'https://elysium.kinetiq.xyz/explorer' } },
  testnet: false,
  gully: { embeddedProvider: false, walletApp: true, gas: 'user-pays', note: 'Read-only from your app. In the Gully ID wallet only the root passkey signs here; the account pays HYPE.' },
} as const satisfies GullyChain

export const ethereum = {
  id: 1,
  name: 'Ethereum',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  // Gully RPC's keyless project does not serve Ethereum: the public endpoints only
  rpcUrls: { default: { http: ['https://ethereum-rpc.publicnode.com', 'https://eth.drpc.org'] } },
  blockExplorers: { default: { name: 'Etherscan', url: 'https://etherscan.io' } },
  contracts: MULTICALL3,
  testnet: false,
  gully: { embeddedProvider: false, walletApp: true, gas: 'user-pays', note: 'Read-only from your app. Sending happens in the Gully ID wallet; the account pays ETH, and Ethereum fees are higher.' },
} as const satisfies GullyChain

/** chains the embedded provider can sign on today */
export const embeddedChains = [gullyChainTestnet] as const
/** the production chains, then the test network (Anubis 6714 is left out: the account contracts are not deployed there) */
export const gullyChains = [base, bnb, robinhood, elysium, ethereum, gullyChainTestnet] as const
export const isEmbeddedChain = (chainId: number) => embeddedChains.some((c) => c.id === chainId)
