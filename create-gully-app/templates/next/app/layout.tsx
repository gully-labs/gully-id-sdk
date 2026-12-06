import type { ReactNode } from 'react'

export const metadata = { title: 'My Gully app', description: 'A Gully Wallet starter on Gully Chain Testnet.' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
