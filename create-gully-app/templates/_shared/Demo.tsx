'use client'
import { GullyProvider, ConnectButton, useGullyWallet, useSendCalls } from '@gullylabs/wallet/react'
import { gullyChainTestnet, isUserRejection, toGullyWalletError } from '@gullylabs/wallet'
import { useEffect, useMemo, useState } from 'react'
import { createPublicClient, erc20Abi, formatUnits, http, type PublicClient } from 'viem'
import { approveAndSwapCalls, quoteMinOut, USDC_E } from './swap'
import './demo.css'

const BURN = '0x000000000000000000000000000000000000dEaD'
const AMOUNT_IN = 10_000n // 0.01 USDC.e

export default function Demo() {
  return (
    <GullyProvider appName="My Gully app">
      <main className="demo">
        <header>
          <h1>My Gully app</h1>
          <ConnectButton theme="auto" />
        </header>
        <p className="muted">Gully Chain Testnet. Test funds only.</p>
        <Actions />
      </main>
    </GullyProvider>
  )
}

function Actions() {
  const { address, wallet } = useGullyWallet()
  const { sendCalls, status, result, error, busy } = useSendCalls()
  const client = useMemo(() => createPublicClient({ chain: gullyChainTestnet, transport: http() }) as PublicClient, [])
  const [note, setNote] = useState('')
  // read ahead of the click: the approval window must open inside the click, with no await before the wallet call
  const [quote, setQuote] = useState<{ balance: bigint; minOut: bigint } | null>(null)
  useEffect(() => {
    if (!address) return
    let live = true
    const read = () =>
      Promise.all([client.readContract({ address: USDC_E, abi: erc20Abi, functionName: 'balanceOf', args: [address] }), quoteMinOut(client, AMOUNT_IN)]).then(
        ([balance, minOut]) => live && setQuote({ balance, minOut }),
        () => live && setQuote(null),
      )
    void read()
    const t = setInterval(read, 15_000)
    return () => {
      live = false
      clearInterval(t)
    }
  }, [address, client, status])

  if (!address) return <p>Connect with your passkey to try a send and a swap.</p>

  const say = (e: unknown) => {
    if (!isUserRejection(e)) setNote(toGullyWalletError(e).message)
  }

  const sign = async () => {
    setNote('')
    try {
      const message = 'Hello from my Gully app'
      const signature = await wallet.signMessage(message)
      const valid = await client.verifyMessage({ address, message, signature })
      setNote(valid ? 'Signature checked on chain.' : 'The signature did not check out.')
    } catch (e) {
      say(e)
    }
  }

  const swap = () => {
    setNote('')
    if (!quote) return setNote('Reading the price. Try again in a moment.')
    if (quote.balance < AMOUNT_IN) return setNote(`You need ${formatUnits(AMOUNT_IN, 6)} USDC.e on the testnet to swap.`)
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 600)
    void sendCalls(approveAndSwapCalls({ account: address, amountIn: AMOUNT_IN, minOut: quote.minOut, deadline }), { intent: 'swap' })
  }

  return (
    <section>
      <div className="row">
        <button onClick={() => void sign()}>Sign a message</button>
        <button disabled={busy} onClick={() => void sendCalls([{ to: BURN, value: 0n }])}>Send 0 ETH</button>
        <button disabled={busy} onClick={swap}>Swap 0.01 USDC.e to WETH</button>
      </div>
      <p role="status">
        {busy ? 'Waiting for the wallet…' : status === 'success' ? 'Done.' : status === 'failed' ? (error?.message ?? 'The transaction failed.') : note}
        {result?.transactionHash ? (
          <>
            {' '}
            <a href={`${gullyChainTestnet.blockExplorers.default.url}/tx/${result.transactionHash}`} target="_blank" rel="noopener noreferrer">View transaction</a>
          </>
        ) : null}
      </p>
    </section>
  )
}
