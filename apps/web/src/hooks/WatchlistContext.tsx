import { createContext, useContext } from 'react'
import type { useWatchlist } from './useWatchlist'

type WatchlistContextType = ReturnType<typeof useWatchlist>

export const WatchlistContext = createContext<WatchlistContextType | null>(null)

export function useWatchlistContext() {
  const ctx = useContext(WatchlistContext)
  if (!ctx) throw new Error('useWatchlistContext must be used within WatchlistContext.Provider')
  return ctx
}
