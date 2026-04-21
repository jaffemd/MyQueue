import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { tmdb } from '../lib/tmdb'
import { tvmaze } from '../lib/tvmaze'
import { useAuth } from './useAuth'

export interface WatchlistEntry {
  id: string
  user_id: string
  content_id: string
  content_type: 'movie' | 'tv'
  status: 'want_to_watch' | 'watching' | 'watched'
  title: string | null
  poster_path: string | null
  network: string | null
  episodes_seen: number
  total_episodes: number | null
  current_season: number | null
  current_episode: number | null
  season_episode_count: number | null
  total_seasons: number | null
  air_day: string | null
  tvmaze_id: string | null
  sort_order: number | null
  added_at: string
  updated_at: string
}

interface AddItemParams {
  tmdbId: number
  contentType: 'movie' | 'tv'
  title: string
  network: string | null
  episodesSeen: number
  totalEpisodes: number | null
  currentSeason: number | null
  currentEpisode: number | null
  seasonEpisodeCount: number | null
  totalSeasons: number | null
  airDay: string | null
  posterPath: string | null
}

export function useWatchlist() {
  const { user } = useAuth()
  const [items, setItems] = useState<WatchlistEntry[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!user) return
    const { data } = await supabase
      .from('watchlist_items')
      .select('*')
      .eq('user_id', user.id)
      .order('added_at', { ascending: false })
    setItems(data ?? [])
    setLoading(false)
  }, [user])

  useEffect(() => { fetch() }, [fetch])

  const addItem = async (params: AddItemParams) => {
    if (!user) return

    // For TV shows, look up TVMaze ID via TMDB external_ids
    let tvmazeId: string | null = null
    if (params.contentType === 'tv') {
      try {
        const detail = await tmdb.tv(params.tmdbId)
        const imdbId = detail.external_ids?.imdb_id
        if (imdbId) {
          const tvShow = await tvmaze.lookupByImdb(imdbId)
          if (tvShow?.id) tvmazeId = String(tvShow.id)
        }
      } catch {
        // Non-fatal — TVMaze lookup failure just means On Today won't match this show
      }
    }

    const { data, error } = await supabase
      .from('watchlist_items')
      .insert({
        user_id: user.id,
        content_id: String(params.tmdbId),
        content_type: params.contentType,
        status: 'want_to_watch',
        title: params.title,
        poster_path: params.posterPath,
        network: params.network,
        episodes_seen: params.episodesSeen,
        total_episodes: params.totalEpisodes,
        current_season: params.currentSeason,
        current_episode: params.currentEpisode,
        season_episode_count: params.seasonEpisodeCount,
        total_seasons: params.totalSeasons,
        air_day: params.airDay,
        tvmaze_id: tvmazeId,
      })
      .select()
      .single()

    if (error) throw error

    await supabase.from('feed_events').insert({
      user_id: user.id,
      event_type: 'added_to_watchlist',
      content_id: String(params.tmdbId),
      content_type: params.contentType,
      metadata: { title: params.title, poster_path: params.posterPath },
    })

    setItems(prev => [data, ...prev])
    return data as WatchlistEntry
  }

  const markWatched = async (contentId: string, contentType: 'movie' | 'tv', title: string) => {
    if (!user) return

    const { data, error } = await supabase
      .from('watchlist_items')
      .update({ status: 'watched', updated_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('content_id', contentId)
      .eq('content_type', contentType)
      .select()
      .single()

    if (error) throw error

    await supabase.from('feed_events').insert({
      user_id: user.id,
      event_type: 'marked_watched',
      content_id: contentId,
      content_type: contentType,
      metadata: { title },
    })

    setItems(prev => prev.map(i => i.content_id === contentId && i.content_type === contentType ? data : i))
    return data as WatchlistEntry
  }

  const removeItem = async (id: string) => {
    await supabase.from('watchlist_items').delete().eq('id', id)
    setItems(prev => prev.filter(i => i.id !== id))
  }

  const updateProgress = async (contentId: string, episodesSeen: number) => {
    if (!user) return
    const { data } = await supabase
      .from('watchlist_items')
      .update({ episodes_seen: episodesSeen, updated_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('content_id', contentId)
      .select()
      .single()
    if (data) setItems(prev => prev.map(i => i.content_id === contentId ? data : i))
  }

  const saveRating = async (contentId: string, contentType: 'movie' | 'tv', rating: 'loved' | 'liked' | 'disliked') => {
    if (!user) return
    await supabase.from('ratings').upsert({
      user_id: user.id,
      content_id: contentId,
      content_type: contentType,
      rating,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,content_id,content_type' })

    // Update most recent watched feed event metadata to include rating
    const { data: events } = await supabase
      .from('feed_events')
      .select('id, metadata')
      .eq('user_id', user.id)
      .eq('content_id', contentId)
      .eq('content_type', contentType)
      .in('event_type', ['marked_watched', 'finished_show'])
      .order('created_at', { ascending: false })
      .limit(1)
    if (events && events.length > 0) {
      await supabase.from('feed_events')
        .update({ metadata: { ...(events[0].metadata as object), rating } })
        .eq('id', events[0].id)
    }
  }

  const removeRating = async (contentId: string, contentType: 'movie' | 'tv') => {
    if (!user) return
    await supabase.from('ratings')
      .delete()
      .eq('user_id', user.id)
      .eq('content_id', contentId)
      .eq('content_type', contentType)
    // Clear rating from feed event metadata too
    const { data: events } = await supabase
      .from('feed_events')
      .select('id, metadata')
      .eq('user_id', user.id)
      .eq('content_id', contentId)
      .eq('content_type', contentType)
      .in('event_type', ['marked_watched', 'finished_show'])
      .order('created_at', { ascending: false })
      .limit(1)
    if (events && events.length > 0) {
      const { rating: _removed, ...rest } = events[0].metadata as Record<string, unknown>
      await supabase.from('feed_events').update({ metadata: rest }).eq('id', events[0].id)
    }
  }

  const getRating = async (contentId: string, contentType: 'movie' | 'tv') => {
    if (!user) return null
    const { data } = await supabase
      .from('ratings')
      .select('rating')
      .eq('user_id', user.id)
      .eq('content_id', contentId)
      .eq('content_type', contentType)
      .maybeSingle()
    return data?.rating ?? null
  }

  const isInWatchlist = (contentId: string, contentType: 'movie' | 'tv') =>
    items.find(i => i.content_id === String(contentId) && i.content_type === contentType) ?? null

  return { items, loading, addItem, markWatched, removeItem, updateProgress, saveRating, removeRating, getRating, isInWatchlist, refresh: fetch }
}
