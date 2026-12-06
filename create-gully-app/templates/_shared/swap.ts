import { encodeFunctionData, erc20Abi, parseAbi, type Address, type PublicClient } from 'viem'

// Gully Chain Testnet (485590)
export const USDC_E: Address = '0x65Ba03c6FA90Ed549f465D4c8f2e784D6eEB7E76'
export const WETH: Address = '0x26aCCCb2e98ca9e067E58668Aa3B101beF432754'
export const SWAP_ROUTER: Address = '0x1283a251E34296675CC5130A2B02871384c0436a'
/** the WETH / USDC.e 0.30% pool */
export const POOL: Address = '0x449523afe4d440af509223452af23c8846457c3e'
export const POOL_FEE = 3000

const routerAbi = parseAbi([
  'struct ExactInputSingleParams { address tokenIn; address tokenOut; uint24 fee; address recipient; uint256 amountIn; uint256 amountOutMinimum; uint160 sqrtPriceLimitX96; uint256 deadline; bool unwrapETH; }',
  'function exactInputSingle(ExactInputSingleParams params) payable returns (uint256)',
])
const poolAbi = parseAbi(['function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool)'])

/** WETH out for USDC.e in at the pool's price, after the 0.30% fee and `slippageBps` of price protection (WETH is token0) */
export function minWethOut(amountIn: bigint, sqrtPriceX96: bigint, slippageBps = 100n): bigint {
  if (sqrtPriceX96 === 0n) throw new Error('The pool has no price.')
  const out = (amountIn << 192n) / (sqrtPriceX96 * sqrtPriceX96)
  return (out * 997n * (10_000n - slippageBps)) / (1000n * 10_000n)
}

/** one atomic batch: approve the exact amount, then swap it */
export function approveAndSwapCalls(a: { account: Address; amountIn: bigint; minOut: bigint; deadline: bigint }) {
  return [
    { to: USDC_E, data: encodeFunctionData({ abi: erc20Abi, functionName: 'approve', args: [SWAP_ROUTER, a.amountIn] }) },
    {
      to: SWAP_ROUTER,
      data: encodeFunctionData({
        abi: routerAbi,
        functionName: 'exactInputSingle',
        args: [{ tokenIn: USDC_E, tokenOut: WETH, fee: POOL_FEE, recipient: a.account, amountIn: a.amountIn, amountOutMinimum: a.minOut, sqrtPriceLimitX96: 0n, deadline: a.deadline, unwrapETH: false }],
      }),
    },
  ] as const
}

export async function quoteMinOut(client: PublicClient, amountIn: bigint) {
  const [sqrtPriceX96] = await client.readContract({ address: POOL, abi: poolAbi, functionName: 'slot0' })
  return minWethOut(amountIn, sqrtPriceX96)
}
