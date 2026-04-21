import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth'
import { useWatchlistContext } from './WatchlistContext'

export interface EpisodeProgressEntry {
  id: string
  episode_id: string
  season_number: number
  episode_number: number
  watched_at: string
  rating: 'loved' | 'liked' | 'disliked' | null
}

export function useEpisodeProgress(tmdbShowId: string | undefined) {
  const { user } = useAuth()
  const { items } = useWatchlistContext()
  const [progress, setProgress] = useState<EpisodeProgressEntry[]>([])
  const [loading, setLoading] = useState(true)

  const watchlistEntry = items.find(
    i => i.content_id === tmdbShowId && i.content_type === 'tv'
  )

  const fetch = useCallback(async () => {
    if (!user || !tmdbShowId) return
    const { data } = await supabase
      .from('episode_progress')
      .select('id, episode_id, season_number, episode_number, watched_at, rating')
      .eq('user_id', user.id)
      .eq('show_id', tmdbShowId)
    setProgress(data ?? [])
    setLoading(false)
  }, [user, tmdbShowId])

  useEffect(() => { fetch() }, [fetch])

  const isWatched = (episodeId: string) =>
    progress.some(p => p.episode_id === episodeId)

  const getEpisodeRating = (episodeId: string) =>
    progress.find(p => p.episode_id === episodeId)?.rating ?? null

  const markEpisodeWatched = async (
    episodeId: string,
    seasonNumber: number,
    episodeNumber: number,
    totalEpisodesInShow: number | null,
    onFinished?: () => void,
    rating?: 'loved' | 'liked' | 'disliked',
    episodeTitle?: string
  ) => {
    if (!user || !tmdbShowId || !watchlistEntry) return

    const { data: ep } = await supabase
      .from('episode_progress')
      .insert({
        user_id: user.id,
        show_id: tmdbShowId,
        episode_id: String(episodeId),
        season_number: seasonNumber,
        episode_number: episodeNumber,
        rating: rating ?? null,
      })
      .select()
      .single()

    if (ep) setProgress(prev => [...prev, ep])

    const newTotal = progress.length + 1
    const isFirstEver = progress.length === 0
    const allDone = totalEpisodesInShow != null && newTotal >= totalEpisodesInShow

    const updates: Record<string, unknown> = {
      episodes_seen: newTotal,
      updated_at: new Date().toISOString(),
    }

    const storedSeason = watchlistEntry.current_season ?? 0
    const storedEp = watchlistEntry.current_episode ?? 0
    if (seasonNumber > storedSeason || (seasonNumber === storedSeason && episodeNumber > storedEp)) {
      updates.current_season = seasonNumber
      updates.current_episode = episodeNumber
    }

    if (isFirstEver) updates.status = 'watching'

    if (allDone) {
      updates.status = 'watched'
      await supabase.from('feed_events').insert({
        user_id: user.id,
        event_type: 'finished_show',
        content_id: tmdbShowId,
        content_type: 'tv',
        metadata: { title: watchlistEntry.title },
      })
      onFinished?.()
    } else {
      await supabase.from('feed_events').insert({
        user_id: user.id,
        event_type: 'marked_watched',
        content_id: tmdbShowId,
        content_type: 'tv',
        metadata: {
          title: watchlistEntry.title,
          season: seasonNumber,
          episode: episodeNumber,
          episode_title: episodeTitle ?? null,
          ...(rating ? { rating } : {}),
        },
      })
    }

    await supabase
      .from('watchlist_items')
      .update(updates)
      .eq('id', watchlistEntry.id)
  }

  const rateEpisode = async (episodeId: string, rating: 'loved' | 'liked' | 'disliked' | null) => {
    if (!user || !tmdbShowId) return
    await supabase
      .from('episode_progress')
      .update({ rating })
      .eq('user_id', user.id)
      .eq('episode_id', String(episodeId))
      .eq('show_id', tmdbShowId)
    setProgress(prev => prev.map(p =>
      p.episode_id === String(episodeId) ? { ...p, rating } : p
    ))
  }

  const unmarkEpisode = async (episodeId: string) => {
    if (!user || !tmdbShowId || !watchlistEntry) return

    await supabase
      .from('episode_progress')
      .delete()
      .eq('user_id', user.id)
      .eq('episode_id', String(episodeId))
      .eq('show_id', tmdbShowId)

    setProgress(prev => prev.filter(p => p.episode_id !== String(episodeId)))

    const newTotal = Math.max(0, progress.length - 1)
    await supabase
      .from('watchlist_items')
      .update({ episodes_seen: newTotal, updated_at: new Date().toISOString() })
      .eq('id', watchlistEntry.id)
  }

  return { progress, loading, isWatched, getEpisodeRating, markEpisodeWatched, rateEpisode, unmarkEpisode, watchlistEntry }
}
