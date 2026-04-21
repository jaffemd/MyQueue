import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useWatchlistContext } from '../../hooks/WatchlistContext'
import { useOnDeck } from '../../hooks/useOnDeck'
import { useQuickMark } from '../../hooks/useQuickMark'
import { useFeed } from '../../hooks/useFeed'
import { MarkEpisodeSheet } from '../../components/MarkEpisodeSheet'
import { supabase } from '../../lib/supabase'
import { POSTER_THUMB } from '../../lib/tmdb'

const FEED_LAST_VISIT_KEY = 'myqueue_feed_last_visit'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

export function HomeScreen() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { items } = useWatchlistContext()
  const toWatchCount = items.filter(i => i.status !== 'watched').length
  const { onDeck, loading } = useOnDeck()
  const { events: feedEvents } = useFeed()
  const [newFeedCount, setNewFeedCount] = useState(0)

  useEffect(() => {
    const lastVisit = localStorage.getItem(FEED_LAST_VISIT_KEY)
    if (!lastVisit || feedEvents.length === 0) { setNewFeedCount(feedEvents.length); return }
    const count = feedEvents.filter(e => new Date(e.created_at) > new Date(lastVisit)).length
    setNewFeedCount(count)
  }, [feedEvents])
  const { sheetOpen, sheetEntry, sheetEpisode, openQuickMark, closeSheet } = useQuickMark()

  const handleQuickMarkConfirm = async (rating?: 'loved' | 'liked' | 'disliked') => {
    if (!user || !sheetEntry || !sheetEpisode) { closeSheet(); return }
    const { data: existing } = await supabase
      .from('episode_progress')
      .select('id')
      .eq('user_id', user.id)
      .eq('episode_id', sheetEpisode.episodeId)
      .eq('show_id', sheetEntry.content_id)
      .maybeSingle()
    if (!existing) {
      await supabase.from('episode_progress').insert({
        user_id: user.id,
        show_id: sheetEntry.content_id,
        episode_id: sheetEpisode.episodeId,
        season_number: sheetEpisode.season,
        episode_number: sheetEpisode.episode,
        rating: rating ?? null,
      })
      const { count } = await supabase
        .from('episode_progress')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('show_id', sheetEntry.content_id)
      const episodesSeen = count ?? 0
      const updates: Record<string, unknown> = {
        episodes_seen: episodesSeen,
        updated_at: new Date().toISOString(),
      }
      const storedSeason = sheetEntry.current_season ?? 0
      const storedEp = sheetEntry.current_episode ?? 0
      if (sheetEpisode.season > storedSeason || (sheetEpisode.season === storedSeason && sheetEpisode.episode > storedEp)) {
        updates.current_season = sheetEpisode.season
        updates.current_episode = sheetEpisode.episode
      }
      if (episodesSeen === 1) updates.status = 'watching'

      await supabase.from('feed_events').insert({
        user_id: user.id,
        event_type: 'marked_watched',
        content_id: sheetEntry.content_id,
        content_type: 'tv',
        metadata: {
          title: sheetEntry.title,
          season: sheetEpisode.season,
          episode: sheetEpisode.episode,
          ...(rating ? { rating } : {}),
        },
      })

      await supabase.from('watchlist_items').update(updates).eq('id', sheetEntry.id)
    }
    closeSheet()
  }

  const displayName = user?.user_metadata?.full_name
    || user?.user_metadata?.username
    || user?.email?.split('@')[0]
    || 'there'

  const initials = getInitials(displayName)

  return (
    <div className="px-5 pt-14 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-7">
        <div>
          <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '1rem' }}>{getGreeting()},</p>
          <h1 style={{ color: '#f0f0f5', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.5px', lineHeight: 1.1 }}>
            {displayName}
          </h1>
        </div>
        <div
          className="flex items-center justify-center font-bold"
          style={{
            width: '2.625rem', height: '2.625rem', borderRadius: '50%',
            background: 'linear-gradient(135deg, oklch(72% 0.18 65), oklch(60% 0.2 55))',
            color: '#000', fontSize: '1rem', flexShrink: 0,
          }}
        >
          {initials}
        </div>
      </div>

      {/* Shortcut cards */}
      <div className="grid grid-cols-2 gap-3 mb-8">
        <button
          onClick={() => navigate('/watchlist')}
          className="text-left p-4 rounded-2xl"
          style={{ background: '#16161f', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase' }}>Watchlist</p>
          <p style={{ color: '#f0f0f5', fontSize: '2rem', fontWeight: 800, lineHeight: 1.1, marginTop: '0.25rem' }}>{toWatchCount || '—'}</p>
          <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>to watch</p>
        </button>
        <button
          onClick={() => navigate('/feed')}
          className="text-left p-4 rounded-2xl"
          style={{ background: '#16161f', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase' }}>Feed</p>
          <p style={{ color: '#f0f0f5', fontSize: '2rem', fontWeight: 800, lineHeight: 1.1, marginTop: '0.25rem' }}>{newFeedCount || '—'}</p>
          <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>new updates</p>
        </button>
      </div>

      {/* On Deck */}
      <h2 style={{ color: '#f0f0f5', fontSize: '1.0625rem', fontWeight: 800, letterSpacing: '-0.3px', marginBottom: '1rem' }}>
        On Deck
      </h2>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-6 h-6 rounded-full border-2 animate-spin"
            style={{ borderColor: 'oklch(72% 0.18 65)', borderTopColor: 'transparent' }} />
        </div>
      ) : onDeck.length > 0 ? (
        <div className="flex flex-col gap-3">
          {onDeck.map(({ entry, episodesAired, nextAirDay, allReleased }) => {
            const seen = entry.current_episode ?? 0
            const seasonTotal = entry.season_episode_count ?? episodesAired
            const unwatched = episodesAired - seen
            const unreleased = Math.max(0, seasonTotal - episodesAired)
            const season = entry.current_season ?? 1

            return (
              <div
                key={entry.id}
                className="w-full flex items-center gap-3"
                style={{ background: '#16161f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '0.75rem', padding: '0.75rem' }}
              >
              <button
                onClick={() => navigate(`/detail/${entry.content_type}/${entry.content_id}`)}
                className="flex items-center gap-3 text-left flex-1 min-w-0"
              >
                {/* Poster */}
                <div style={{ width: '2.75rem', height: '4rem', borderRadius: '0.375rem', flexShrink: 0, overflow: 'hidden', background: '#262635' }}>
                  {entry.poster_path ? (
                    <img src={`${POSTER_THUMB}${entry.poster_path}`} alt={entry.title ?? ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center" style={{ color: 'rgba(240,240,245,0.28)' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18 4H6C4.9 4 4 4.9 4 6v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 11.5v-7l6 3.5-6 3.5z"/>
                      </svg>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate" style={{ color: '#f0f0f5', fontSize: '0.9375rem' }}>{entry.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {entry.network && (
                      <span style={{ background: 'oklch(72% 0.18 65 / 0.18)', color: 'oklch(72% 0.18 65)', borderRadius: '0.25rem', fontSize: '0.6875rem', fontWeight: 700, padding: '0.125rem 0.375rem' }}>
                        {entry.network}
                      </span>
                    )}
                    <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem' }}>
                      S{season} · <span style={{ color: 'oklch(72% 0.18 65)' }}>{unwatched} new</span>
                    </p>
                  </div>

                  {/* Progress bar: seen / aired / total */}
                  {episodesAired > 0 && (
                    <div className="mt-2">
                      <div style={{ width: '100%', height: '0.1875rem', borderRadius: '0.125rem', background: 'rgba(255,255,255,0.08)', overflow: 'hidden', display: 'flex' }}>
                        {/* Watched portion */}
                        <div style={{ height: '100%', width: `${(seen / seasonTotal) * 100}%`, background: 'oklch(72% 0.18 65)', borderRadius: '0.125rem', flexShrink: 0 }} />
                        {/* Aired but unwatched */}
                        <div style={{ height: '100%', width: `${(unwatched / seasonTotal) * 100}%`, background: 'oklch(72% 0.18 65 / 0.35)', flexShrink: 0 }} />
                        {/* Unreleased */}
                        <div style={{ height: '100%', flex: 1, background: 'transparent' }} />
                      </div>
                      <p style={{ color: 'rgba(240,240,245,0.6)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                        {seen} of {episodesAired} watched
                        {unreleased > 0 && nextAirDay
                          ? <span style={{ color: 'rgba(240,240,245,0.45)' }}> · {unreleased} more · <span style={{ color: 'oklch(72% 0.18 65 / 0.85)' }}>{nextAirDay}s</span></span>
                          : unreleased > 0
                          ? <span style={{ color: 'rgba(240,240,245,0.45)' }}> · {unreleased} unreleased</span>
                          : allReleased
                          ? <span style={{ color: 'rgba(240,240,245,0.45)' }}> · All Released</span>
                          : null}
                      </p>
                    </div>
                  )}
                </div>
              </button>

              {/* Quick-mark button */}
              {entry.tvmaze_id && (
                <button
                  onClick={() => openQuickMark(entry)}
                  style={{
                    width: '2rem', height: '2rem', borderRadius: '50%', flexShrink: 0,
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                  title="Mark next episode watched"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="oklch(72% 0.18 65)" strokeWidth="2.5" strokeLinecap="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </button>
              )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12">
          <p style={{ color: 'rgba(240,240,245,0.28)', fontSize: '0.9375rem' }}>You're all caught up</p>
          <p style={{ color: 'rgba(240,240,245,0.2)', fontSize: '0.8125rem', marginTop: '0.375rem' }}>Add shows to your watchlist to track progress</p>
        </div>
      )}

      <MarkEpisodeSheet
        open={sheetOpen}
        showTitle={sheetEntry?.title ?? ''}
        episode={sheetEpisode}
        onConfirm={handleQuickMarkConfirm}
        onCancel={closeSheet}
      />
    </div>
  )
}
