import { http, createConfig } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import { injected } from 'wagmi/connectors'

export const config = createConfig({
  chains: [sepolia],
  connectors: [
    injected(),
  ],
  transports: {
    [sepolia.id]: http('https://sepolia.infura.io/v3/d3b689b189224a9dbfe36e3b7e2eb9da', {
      batch: true
    }),
  },
})
