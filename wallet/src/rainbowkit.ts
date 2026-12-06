import type { CreateConnectorFn } from '@wagmi/core'
import type { GullyWalletOptions } from './client'
import { GULLY_WALLET_ICON } from './core/assets.generated'
import { gullyWallet } from './wagmi'

/**
 * RainbowKit wallet entry (written against RainbowKit 2.2.11's Wallet type; that release needs wagmi 2):
 *   connectorsForWallets([{ groupName: 'Recommended', wallets: [gullyRainbowWallet({ appName: 'My app' })] }], { appName, projectId })
 */
export const gullyRainbowWallet = (options: GullyWalletOptions) => () => ({
  id: 'gully-wallet',
  name: 'Gully Wallet',
  rdns: 'xyz.gullyid.wallet',
  iconUrl: GULLY_WALLET_ICON,
  iconBackground: '#05080D',
  installed: true,
  createConnector: (walletDetails: any): CreateConnectorFn => {
    const inner = gullyWallet(options) as unknown as (c: unknown) => Record<string, unknown>
    return ((config: unknown) => ({ ...inner(config), ...walletDetails })) as unknown as CreateConnectorFn
  },
})
