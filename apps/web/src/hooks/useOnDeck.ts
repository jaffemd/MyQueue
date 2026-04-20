import { useEffect, useState } from 'react'
import { getEpisodes, airedEpisodesInSeason, mostRecentAirDate, nextUnreleasedAirDay, allReleasedInSeason } from '../lib/tvmazeCache'
import { useWatchlistContext } from './WatchlistContext'
import type { WatchlistEntry } from './useWatchlist'

export interface OnDeckItem {
  entry: WatchlistEntry
  episodesAired: number
  mostRecentAirDate: string | null
  nextAirDay: string | null
  allReleased: boolean
}

export function useOnDeck() {
  const { items } = useWatchlistContext()
  const [onDeck, setOnDeck] = useState<OnDeckItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const tvItems = items.filter(
      i => i.content_type === 'tv' && i.status !== 'watched'
    )

    if (tvItems.length === 0) {
      setOnDeck([])
      setLoading(false)
      return
    }

    setLoading(true)

    Promise.all(
      tvItems.map(async item => {
        const season = item.current_season ?? 1
        const seen = item.current_episode ?? 0

        if (!item.tvmaze_id) {
          return { entry: item, episodesAired: seen, mostRecentAirDate: null, nextAirDay: null, allReleased: false }
        }

        try {
          const episodes = await getEpisodes(item.tvmaze_id)
          const aired = airedEpisodesInSeason(episodes, season)
          const latestAir = mostRecentAirDate(episodes, season)
          const nextAirDay = nextUnreleasedAirDay(episodes, season)
          const allReleased = allReleasedInSeason(episodes, season)
          return { entry: item, episodesAired: aired.length, mostRecentAirDate: latestAir, nextAirDay, allReleased }
        } catch {
          return { entry: item, episodesAired: seen, mostRecentAirDate: null, nextAirDay: null, allReleased: false }
        }
      })
    ).then(results => {
      // Only include shows with unwatch episodes available
      const due = results.filter(r => r.episodesAired > (r.entry.current_episode ?? 0))
      // Sort by most recent air date descending (most recently updated first)
      due.sort((a, b) => {
        if (!a.mostRecentAirDate) return 1
        if (!b.mostRecentAirDate) return -1
        return b.mostRecentAirDate.localeCompare(a.mostRecentAirDate)
      })
      setOnDeck(due)
      setLoading(false)
    })
  }, [items])

  return { onDeck, loading }
}
