import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth'

export interface FeedEventRow {
  id: string
  user_id: string
  event_type: 'marked_watched' | 'finished_show'
  content_id: string
  content_type: 'movie' | 'tv'
  metadata: {
    title?: string
    poster_path?: string | null
    rating?: string
    season?: number
    episode?: number
    episode_title?: string | null
  }
  created_at: string
  profile: {
    id: string
    username: string
    display_name: string | null
    accent_color: string
  } | null
}

export function useFeed() {
  const { user } = useAuth()
  const [events, setEvents] = useState<FeedEventRow[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!user) return
    setLoading(true)

    const { data: rawEvents } = await supabase
      .from('feed_events')
      .select('id, user_id, event_type, content_id, content_type, metadata, created_at')
      .in('event_type', ['marked_watched', 'finished_show'])
      .order('created_at', { ascending: false })
      .limit(100)

    if (!rawEvents || rawEvents.length === 0) {
      setEvents([])
      setLoading(false)
      return
    }

    const userIds = [...new Set(rawEvents.map(e => e.user_id))]
    const contentIds = [...new Set(rawEvents.map(e => e.content_id))]

    const [{ data: profiles }, { data: ratingsData }] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, username, display_name, accent_color')
        .in('id', userIds),
      supabase
        .from('ratings')
        .select('user_id, content_id, content_type, rating')
        .in('user_id', userIds)
        .in('content_id', contentIds),
    ])

    const profileMap = Object.fromEntries((profiles ?? []).map(p => [p.id, p]))
    const ratingMap = Object.fromEntries(
      (ratingsData ?? []).map(r => [`${r.user_id}:${r.content_id}:${r.content_type}`, r.rating])
    )

    setEvents(rawEvents.map(e => {
      const meta = (e.metadata ?? {}) as FeedEventRow['metadata']
      const rating = meta.rating ?? ratingMap[`${e.user_id}:${e.content_id}:${e.content_type}`]
      return {
        ...e,
        metadata: rating ? { ...meta, rating } : meta,
        profile: profileMap[e.user_id] ?? null,
      }
    }))
    setLoading(false)
  }, [user])

  useEffect(() => { fetch() }, [fetch])

  return { events, loading, refresh: fetch }
}
