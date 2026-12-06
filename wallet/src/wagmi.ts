import type { CreateConnectorFn } from '@wagmi/core'
import { embeddedChains, isEmbeddedChain } from './chains'
import { createGullyWallet, type GullyWallet, type GullyWalletOptions } from './client'
import { GULLY_WALLET_ICON } from './core/assets.generated'
import { GullyWalletError, toGullyWalletError } from './errors'

const RDNS = 'xyz.gullyid.wallet'

/**
 * wagmi connector (wagmi 2 and 3). It carries the EIP-6963 rdns, so wagmi does not list Gully Wallet twice.
 * `type` is 'injected' because ConnectKit and RainbowKit treat browser wallets by that type.
 */
export function gullyWallet(options: GullyWalletOptions & { wallet?: GullyWallet }): CreateConnectorFn {
  const wallet = options.wallet ?? createGullyWallet(options)
  const fn = (config: any) => {
    let onAccounts: ((a: string[]) => void) | undefined
    let onChain: ((c: string) => void) | undefined
    let onGone: (() => void) | undefined

    const detach = () => {
      const p = wallet.getProvider()
      if (onAccounts) p.removeListener('accountsChanged', onAccounts)
      if (onChain) p.removeListener('chainChanged', onChain)
      if (onGone) p.removeListener('disconnect', onGone)
      onAccounts = onChain = onGone = undefined
    }
    const attach = () => {
      if (onAccounts) return
      const p = wallet.getProvider()
      onGone = () => {
        detach()
        config.emitter.emit('disconnect')
      }
      onAccounts = (a) => {
        if (a.length) config.emitter.emit('change', { accounts: a })
        else onGone?.()
      }
      onChain = (c) => config.emitter.emit('change', { chainId: Number(c) })
      p.on('accountsChanged', onAccounts)
      p.on('chainChanged', onChain)
      p.on('disconnect', onGone)
    }
    const chainIdNow = () => wallet.getState().chainId ?? embeddedChains[0].id

    return {
      id: RDNS,
      name: 'Gully Wallet',
      type: 'injected',
      rdns: RDNS,
      icon: GULLY_WALLET_ICON,
      async setup() {},
      async connect(params: { chainId?: number; isReconnecting?: boolean; withCapabilities?: boolean } = {}) {
        try {
          const address = params.isReconnecting ? wallet.getState().address : await wallet.connect()
          if (!address) throw new GullyWalletError('NOT_CONNECTED', 'Gully Wallet is not connected.')
          attach()
          if (params.chainId && params.chainId !== chainIdNow()) await wallet.switchChain(params.chainId)
          return { accounts: params.withCapabilities ? [{ address, capabilities: {} }] : [address], chainId: chainIdNow() }
        } catch (e) {
          throw toGullyWalletError(e)
        }
      },
      async disconnect() {
        detach()
        await wallet.disconnect()
      },
      async getAccounts() {
        const a = wallet.getState().address
        return a ? [a] : []
      },
      async getChainId() {
        return chainIdNow()
      },
      async getProvider() {
        return typeof window === 'undefined' ? undefined : wallet.getProvider()
      },
      async isAuthorized() {
        return typeof window !== 'undefined' && !!wallet.getState().address
      },
      async switchChain({ chainId }: { chainId: number }) {
        if (!isEmbeddedChain(chainId)) throw new GullyWalletError('UNSUPPORTED_CHAIN', `Gully Wallet signs on chain ${embeddedChains[0].id} from an app today, not ${chainId}.`)
        const chain = config.chains.find((c: { id: number }) => c.id === chainId)
        if (!chain) throw new GullyWalletError('UNSUPPORTED_CHAIN', `Chain ${chainId} is not in your wagmi config.`)
        await wallet.switchChain(chainId)
        return chain
      },
      onAccountsChanged(a: string[]) {
        config.emitter.emit('change', { accounts: a })
      },
      onChainChanged(c: string) {
        config.emitter.emit('change', { chainId: Number(c) })
      },
      onDisconnect() {
        config.emitter.emit('disconnect')
      },
    }
  }
  return fn as unknown as CreateConnectorFn
}
