import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth'
import { getEpisodes, nextUnwatchedEpisode } from '../lib/tvmazeCache'
import { useWatchlistContext } from './WatchlistContext'
import type { WatchlistEntry } from './useWatchlist'
import type { EpisodeToMark } from '../components/MarkEpisodeSheet'

export function useQuickMark() {
  const { user } = useAuth()
  const { items: _items } = useWatchlistContext()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetEntry, setSheetEntry] = useState<WatchlistEntry | null>(null)
  const [sheetEpisode, setSheetEpisode] = useState<EpisodeToMark | null>(null)

  const openQuickMark = useCallback(async (entry: WatchlistEntry) => {
    if (!entry.tvmaze_id) return
    try {
      const episodes = await getEpisodes(entry.tvmaze_id)
      // Get already-watched episode IDs from DB
      const { data: progress } = user
        ? await supabase
            .from('episode_progress')
            .select('episode_id')
            .eq('user_id', user.id)
            .eq('show_id', entry.content_id)
        : { data: [] }
      const watchedIds = new Set((progress ?? []).map((p: { episode_id: string }) => p.episode_id))
      const season = entry.current_season ?? 1
      const next = nextUnwatchedEpisode(episodes, season, watchedIds)
      if (!next) return  // nothing to mark
      setSheetEntry(entry)
      setSheetEpisode({
        episodeId: String(next.id),
        season: next.season,
        episode: next.number ?? 0,
        title: next.name,
        airdate: next.airdate || null,
      })
      setSheetOpen(true)
    } catch {
      // If TVMaze lookup fails, do nothing
    }
  }, [user])

  const closeSheet = useCallback(() => {
    setSheetOpen(false)
    setSheetEntry(null)
    setSheetEpisode(null)
  }, [])

  return { sheetOpen, sheetEntry, sheetEpisode, openQuickMark, closeSheet }
}
