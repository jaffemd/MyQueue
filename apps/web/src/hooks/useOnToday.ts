import { useEffect, useState } from 'react'
import { tvmaze } from '../lib/tvmaze'
import { useWatchlistContext } from './WatchlistContext'

export interface TodayEpisode {
  tvmazeEpisodeId: number
  showName: string
  episodeLabel: string
  network: string
  airTime: string
  tmdbId: string
  posterPath: string | null
}

const scheduleCache: Record<string, unknown[]> = {}

function todayString() {
  return new Date().toISOString().slice(0, 10)
}

export function useOnToday() {
  const { items } = useWatchlistContext()
  const [episodes, setEpisodes] = useState<TodayEpisode[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const tvItems = items.filter(i => i.content_type === 'tv' && i.tvmaze_id && i.status !== 'watched')
    if (tvItems.length === 0) { setEpisodes([]); setLoading(false); return }

    const date = todayString()

    async function load() {
      setLoading(true)
      try {
        if (!scheduleCache[date]) {
          scheduleCache[date] = await tvmaze.schedule(date)
        }
        const schedule: unknown[] = scheduleCache[date]

        const tvmazeIds = new Set(tvItems.map(i => i.tvmaze_id!))

        // Build a lookup from tvmaze_id → watchlist item (for tmdb_id + poster)
        const idToItem = Object.fromEntries(tvItems.map(i => [i.tvmaze_id!, i]))

        const matched = (schedule as any[])
          .filter(ep => tvmazeIds.has(String(ep.show?.id)))
          .map(ep => {
            const item = idToItem[String(ep.show.id)]
            const season = ep.season
            const epNum = ep.number
            return {
              tvmazeEpisodeId: ep.id,
              showName: ep.show.name,
              episodeLabel: `S${season} E${epNum}${ep.name ? ` · ${ep.name}` : ''}`,
              network: ep.show.network?.name ?? ep.show.webChannel?.name ?? 'TV',
              airTime: ep.airtime ?? '',
              tmdbId: item.content_id,
              posterPath: item.poster_path,
            } satisfies TodayEpisode
          })
          .sort((a, b) => a.airTime.localeCompare(b.airTime))

        setEpisodes(matched)
      } catch {
        setEpisodes([])
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [items])

  return { episodes, loading }
}
