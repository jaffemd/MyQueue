import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { POSTER_THUMB } from '../../lib/tmdb'

interface Profile {
  id: string
  username: string
  display_name: string | null
  accent_color: string
  friend_code: string | null
}

interface WatchlistItem {
  id: string
  content_id: string
  content_type: 'movie' | 'tv'
  title: string | null
  poster_path: string | null
  status: string
  network: string | null
  current_season: number | null
  current_episode: number | null
  episodes_seen: number | null
  total_episodes: number | null
}

interface FeedEvent {
  id: string
  content_id: string
  content_type: 'movie' | 'tv'
  event_type: string
  metadata: {
    title?: string
    season?: number
    episode?: number
    episode_title?: string | null
    rating?: string
  }
  created_at: string
}

interface ShowGroup {
  content_id: string
  content_type: 'movie' | 'tv'
  title: string
  poster_path: string | null
  rating: string | null
  episodes: FeedEvent[]
  latestAt: string
}

const ACCENT_GRADIENT: Record<string, string> = {
  amber: 'linear-gradient(135deg, oklch(72% 0.18 65), oklch(60% 0.2 55))',
  indigo: 'linear-gradient(135deg, oklch(65% 0.18 265), oklch(55% 0.2 275))',
  teal: 'linear-gradient(135deg, oklch(68% 0.18 195), oklch(58% 0.2 205))',
}

const RATING_EMOJI: Record<string, string> = {
  loved: '👍👍',
  liked: '👍',
  disliked: '👎',
}

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function relativeDate(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days}d ago`
  if (days < 30) return `${Math.floor(days / 7)}w ago`
  return `${Math.floor(days / 30)}mo ago`
}

function PosterThumb({ path, title }: { path: string | null; title: string }) {
  if (!path) {
    return (
      <div className="flex items-center justify-center flex-shrink-0"
        style={{ width: 44, height: 64, borderRadius: 6, background: '#262635', color: 'rgba(240,240,245,0.28)' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18 4H6C4.9 4 4 4.9 4 6v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 11.5v-7l6 3.5-6 3.5z"/>
        </svg>
      </div>
    )
  }
  return (
    <div style={{ width: 44, height: 64, borderRadius: 6, flexShrink: 0, overflow: 'hidden' }}>
      <img src={`${POSTER_THUMB}${path}`} alt={title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
  )
}

export function FriendProfileScreen() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [profile, setProfile] = useState<Profile | null>(null)
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])
  const [showGroups, setShowGroups] = useState<ShowGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!id) return
    load(id)
  }, [id])

  async function load(userId: string) {
    setLoading(true)

    const [
      { data: profileData },
      { data: watchlistData },
      { data: eventsData },
      { data: ratingsData },
    ] = await Promise.all([
      supabase.from('profiles').select('id, username, display_name, accent_color, friend_code').eq('id', userId).single(),
      supabase.from('watchlist_items').select('id, content_id, content_type, title, poster_path, status, network, current_season, current_episode, episodes_seen, total_episodes').eq('user_id', userId),
      supabase.from('feed_events').select('id, content_id, content_type, event_type, metadata, created_at').eq('user_id', userId).in('event_type', ['marked_watched', 'finished_show']).order('created_at', { ascending: false }).limit(200),
      supabase.from('ratings').select('content_id, content_type, rating').eq('user_id', userId),
    ])

    if (!profileData) { setNotFound(true); setLoading(false); return }

    setProfile(profileData)
    setWatchlist((watchlistData ?? []) as WatchlistItem[])

    // Build poster + rating lookups
    const posterMap: Record<string, string | null> = {}
    ;(watchlistData ?? []).forEach((w: WatchlistItem) => { posterMap[w.content_id] = w.poster_path ?? null })

    const ratingMap: Record<string, string> = {}
    ;(ratingsData ?? []).forEach((r: { content_id: string; content_type: string; rating: string }) => {
      ratingMap[`${r.content_id}:${r.content_type}`] = r.rating
    })

    // Group feed events by content_id
    const groupMap: Record<string, ShowGroup> = {}
    ;(eventsData ?? []).forEach((ev: FeedEvent) => {
      const key = ev.content_id
      if (!groupMap[key]) {
        groupMap[key] = {
          content_id: ev.content_id,
          content_type: ev.content_type,
          title: ev.metadata.title ?? 'Unknown',
          poster_path: posterMap[ev.content_id] ?? null,
          rating: ratingMap[`${ev.content_id}:${ev.content_type}`] ?? null,
          episodes: [],
          latestAt: ev.created_at,
        }
      }
      if (ev.event_type === 'marked_watched') groupMap[key].episodes.push(ev)
      if (new Date(ev.created_at) > new Date(groupMap[key].latestAt)) groupMap[key].latestAt = ev.created_at
    })

    setShowGroups(Object.values(groupMap).sort((a, b) => new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime()))
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0d0d14' }}>
        <div className="w-8 h-8 rounded-full border-2 animate-spin"
          style={{ borderColor: 'oklch(72% 0.18 65)', borderTopColor: 'transparent' }} />
      </div>
    )
  }

  if (notFound || !profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3" style={{ background: '#0d0d14' }}>
        <p style={{ color: '#f0f0f5', fontSize: '1.125rem', fontWeight: 700 }}>Profile not found</p>
        <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.875rem' }}>This link may be invalid or expired.</p>
      </div>
    )
  }

  const displayName = profile.display_name || profile.username
  const accentColor = profile.accent_color ?? 'amber'
  const currentlyWatching = watchlist.filter(w => w.status === 'watching' || w.status === 'want_to_watch')
  const watchedCount = watchlist.filter(w => w.status === 'watched' && w.content_type === 'tv').length
  const moviesCount = watchlist.filter(w => w.status === 'watched' && w.content_type === 'movie').length

  return (
    <div style={{ background: '#0d0d14', minHeight: '100vh' }}>
      <div className="px-5 pt-12 pb-16 max-w-lg mx-auto">

        {/* Back button — only show if there's history */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 mb-8"
          style={{ color: 'oklch(72% 0.18 65)', fontSize: '0.9375rem', fontWeight: 600 }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Back
        </button>

        {/* Profile header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div
            className="flex items-center justify-center font-bold mb-4"
            style={{
              width: 80, height: 80, borderRadius: '50%',
              background: ACCENT_GRADIENT[accentColor] ?? ACCENT_GRADIENT.amber,
              color: '#000', fontSize: '1.75rem',
            }}
          >
            {getInitials(displayName)}
          </div>
          <h1 style={{ color: '#f0f0f5', fontSize: '1.625rem', fontWeight: 800, letterSpacing: '-0.4px' }}>
            {displayName}
          </h1>
          <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.9375rem', marginTop: '0.25rem' }}>
            @{profile.username}
          </p>

          {/* Stats row */}
          <div className="flex gap-8 mt-5">
            {[
              { label: 'TV Watched', value: watchedCount },
              { label: 'Movies', value: moviesCount },
              { label: 'Watching', value: currentlyWatching.filter(w => w.status === 'watching').length },
            ].map(s => (
              <div key={s.label} className="flex flex-col items-center">
                <p style={{ color: '#f0f0f5', fontSize: '1.375rem', fontWeight: 800 }}>{s.value}</p>
                <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.75rem', fontWeight: 600, marginTop: '0.125rem' }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Currently watching */}
        {currentlyWatching.length > 0 && (
          <div className="mb-8">
            <h2 style={{ color: '#f0f0f5', fontSize: '1.0625rem', fontWeight: 800, letterSpacing: '-0.3px', marginBottom: '0.875rem' }}>
              Watching
            </h2>
            <div className="flex flex-col gap-2">
              {currentlyWatching.map(item => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 rounded-xl"
                  style={{ background: '#16161f', border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <PosterThumb path={item.poster_path} title={item.title ?? ''} />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate" style={{ color: '#f0f0f5', fontSize: '0.9375rem' }}>{item.title}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      {item.network && (
                        <span style={{ background: 'oklch(72% 0.18 65 / 0.15)', color: 'oklch(72% 0.18 65)', borderRadius: 4, fontSize: '0.6875rem', fontWeight: 700, padding: '0.125rem 0.375rem' }}>
                          {item.network}
                        </span>
                      )}
                      {item.content_type === 'tv' && item.current_season != null && (
                        <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem' }}>
                          S{item.current_season}
                          {item.episodes_seen != null && item.total_episodes
                            ? ` · ${item.episodes_seen} of ${item.total_episodes} ep`
                            : item.episodes_seen
                            ? ` · ${item.episodes_seen} ep`
                            : null}
                        </p>
                      )}
                      {item.status === 'want_to_watch' && (
                        <p style={{ color: 'rgba(240,240,245,0.3)', fontSize: '0.75rem' }}>Up next</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recently watched — grouped by show */}
        {showGroups.length > 0 && (
          <div>
            <h2 style={{ color: '#f0f0f5', fontSize: '1.0625rem', fontWeight: 800, letterSpacing: '-0.3px', marginBottom: '0.875rem' }}>
              Recently Watched
            </h2>
            <div className="flex flex-col gap-3">
              {showGroups.map(group => (
                <div
                  key={group.content_id}
                  className="rounded-2xl overflow-hidden"
                  style={{ background: '#16161f', border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  {/* Show header */}
                  <div className="flex items-center gap-3 p-3">
                    <PosterThumb path={group.poster_path} title={group.title} />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold truncate" style={{ color: '#f0f0f5', fontSize: '0.9375rem' }}>{group.title}</p>
                      <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.8125rem', marginTop: '0.125rem' }}>
                        {group.content_type === 'tv'
                          ? `${group.episodes.length} episode${group.episodes.length !== 1 ? 's' : ''}`
                          : 'Movie'}
                        {' · '}{relativeDate(group.latestAt)}
                      </p>
                    </div>
                    {group.rating && (
                      <span
                        className="flex-shrink-0"
                        style={{
                          background: 'rgba(0,0,0,0.35)',
                          backdropFilter: 'blur(6px)',
                          borderRadius: '999px',
                          padding: '0.25rem 0.625rem',
                          fontSize: '0.875rem',
                          border: '1px solid rgba(255,255,255,0.1)',
                        }}
                      >
                        {RATING_EMOJI[group.rating] ?? ''}
                      </span>
                    )}
                  </div>

                  {/* Episode list */}
                  {group.episodes.length > 0 && (
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      {group.episodes.map((ep, i) => {
                        const { season, episode, episode_title } = ep.metadata
                        return (
                          <div
                            key={ep.id}
                            className="flex items-center justify-between px-3 py-2"
                            style={{ borderTop: i > 0 ? '1px solid rgba(255,255,255,0.04)' : undefined }}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {season != null && episode != null && (
                                <span style={{ color: 'oklch(72% 0.18 65)', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0 }}>
                                  S{season} E{episode}
                                </span>
                              )}
                              {episode_title && (
                                <span className="truncate" style={{ color: 'rgba(240,240,245,0.55)', fontSize: '0.8125rem' }}>
                                  {episode_title}
                                </span>
                              )}
                            </div>
                            {ep.metadata.rating && (
                              <span style={{ fontSize: '0.8125rem', flexShrink: 0, marginLeft: '0.5rem' }}>
                                {RATING_EMOJI[ep.metadata.rating] ?? ''}
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {showGroups.length === 0 && currentlyWatching.length === 0 && (
          <div className="flex flex-col items-center py-16">
            <p style={{ color: 'rgba(240,240,245,0.35)', fontSize: '0.9375rem' }}>Nothing here yet</p>
          </div>
        )}

        {/* Attribution footer */}
        <div className="mt-12 text-center">
          <p style={{ color: 'rgba(240,240,245,0.2)', fontSize: '0.75rem' }}>
            <a href="/" style={{ color: 'oklch(72% 0.18 65 / 0.7)', fontWeight: 600, textDecoration: 'none' }}>MyQueue</a>
            {' · '}Data from{' '}
            <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" style={{ color: 'rgba(240,240,245,0.35)', textDecoration: 'none' }}>TMDB</a>
            {' & '}
            <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer" style={{ color: 'rgba(240,240,245,0.35)', textDecoration: 'none' }}>TVMaze</a>
          </p>
        </div>

      </div>
    </div>
  )
}
