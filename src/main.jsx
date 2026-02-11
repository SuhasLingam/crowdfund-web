import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Buffer } from 'buffer'
import './index.css'
import App from './App.jsx'
import { StateContextProvider } from './context'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { config } from './wagmi'

window.Buffer = window.Buffer || Buffer;

const queryClient = new QueryClient()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <StateContextProvider>
          <App />
        </StateContextProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
)
