import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RatingBadge } from '../../components/RatingBadge'
import { useWatchlistContext } from '../../hooks/WatchlistContext'
import { SwipeToDelete } from '../../components/SwipeToDelete'
import { MarkEpisodeSheet } from '../../components/MarkEpisodeSheet'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import { useQuickMark } from '../../hooks/useQuickMark'
import { getEpisodes, airedEpisodesInSeason, nextUnreleasedAirDay, allReleasedInSeason } from '../../lib/tvmazeCache'
import type { WatchlistEntry } from '../../hooks/useWatchlist'
type Rating = 'loved' | 'liked' | 'disliked'

function PosterPlaceholder() {
  return (
    <div
      className="flex items-center justify-center"
      style={{
        width: '2.75rem',
        height: '4rem',
        borderRadius: '0.375rem',
        background: 'linear-gradient(135deg, #262635, #1e1e2a)',
        flexShrink: 0,
        color: 'rgba(240,240,245,0.28)',
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18 4H6C4.9 4 4 4.9 4 6v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 11.5v-7l6 3.5-6 3.5z"/>
      </svg>
    </div>
  )
}

function Poster({ path, title }: { path: string | null; title: string }) {
  if (!path) return <PosterPlaceholder />
  return (
    <div style={{ width: '2.75rem', height: '4rem', borderRadius: '0.375rem', flexShrink: 0, overflow: 'hidden' }}>
      <img
        src={`https://image.tmdb.org/t/p/w92${path}`}
        alt={title}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    </div>
  )
}

export function WatchlistScreen() {
  const [tab, setTab] = useState<'towatch' | 'watched'>('towatch')
  const navigate = useNavigate()
  const { user } = useAuth()
  const { items, loading, removeItem } = useWatchlistContext()
  const [ratings, setRatings] = useState<Record<string, Rating>>({})
  const [airedCounts, setAiredCounts] = useState<Record<string, number>>({})
  const [airDays, setAirDays] = useState<Record<string, string | null>>({})
  const [allReleased, setAllReleased] = useState<Record<string, boolean>>({})
  const { sheetOpen, sheetEntry, sheetEpisode, openQuickMark, closeSheet } = useQuickMark()

  const toWatch = items.filter(i => i.status !== 'watched')
  const watched = items.filter(i => i.status === 'watched')

  useEffect(() => {
    const tvItems = toWatch.filter(i => i.content_type === 'tv' && i.tvmaze_id)
    if (tvItems.length === 0) return
    Promise.all(
      tvItems.map(async (item: WatchlistEntry) => {
        try {
          const episodes = await getEpisodes(item.tvmaze_id!)
          const season = item.current_season ?? 1
          const aired = airedEpisodesInSeason(episodes, season)
          const airDay = nextUnreleasedAirDay(episodes, season)
          const released = allReleasedInSeason(episodes, season)
          return { id: item.id, aired: aired.length, airDay, released }
        } catch {
          return { id: item.id, aired: item.current_episode ?? 0, airDay: null, released: false }
        }
      })
    ).then(results => {
      setAiredCounts(Object.fromEntries(results.map(r => [r.id, r.aired])))
      setAirDays(Object.fromEntries(results.map(r => [r.id, r.airDay])))
      setAllReleased(Object.fromEntries(results.map(r => [r.id, r.released])))
    })
  }, [toWatch.length])

  useEffect(() => {
    if (!user || watched.length === 0) return
    supabase
      .from('ratings')
      .select('content_id, content_type, rating')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (!data) return
        const map: Record<string, Rating> = {}
        data.forEach(r => { map[`${r.content_id}:${r.content_type}`] = r.rating })
        setRatings(map)
      })
  }, [user, watched.length])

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
      const isFirst = episodesSeen === 1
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
      if (isFirst) updates.status = 'watching'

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

  return (
    <div className="px-5 pt-14 pb-6">
      {/* Header */}
      <h1 style={{ color: '#f0f0f5', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: '1.25rem' }}>
        Watchlist
      </h1>

      {/* Sub-tab pill selector */}
      <div
        className="flex p-1 mb-6"
        style={{ background: '#16161f', borderRadius: '0.625rem', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        {(['towatch', 'watched'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="flex-1 py-2 font-semibold transition-colors"
            style={{
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              background: tab === t ? '#262635' : 'transparent',
              color: tab === t ? '#f0f0f5' : 'rgba(240,240,245,0.5)',
            }}
          >
            {t === 'towatch'
              ? `To Watch · ${toWatch.length}`
              : `Watched · ${watched.length}`}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 rounded-full border-2 animate-spin"
            style={{ borderColor: 'oklch(72% 0.18 65)', borderTopColor: 'transparent' }} />
        </div>
      )}

      {/* To Watch list */}
      {!loading && tab === 'towatch' && (
        <div className="flex flex-col gap-3">
          {toWatch.length === 0 && (
            <p className="text-center py-12" style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.9375rem' }}>
              Nothing here yet — tap + to add something
            </p>
          )}
          {toWatch.map(item => (
            <SwipeToDelete key={item.id} onDelete={() => removeItem(item.id)}>
              <button
                onClick={() => navigate(`/detail/${item.content_type}/${item.content_id}`)}
                className="w-full flex items-center gap-3 text-left"
                style={{ background: '#16161f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '0.75rem', padding: '0.75rem' }}
              >
                <Poster path={item.poster_path} title={item.title ?? item.content_id} />
                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate" style={{ color: '#f0f0f5', fontSize: '0.9375rem' }}>{item.title ?? item.content_id}</p>
                  <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem', marginTop: '0.125rem' }}>
                    {item.content_type === 'tv' ? 'TV' : 'Movie'}
                    {item.network && <> · <span style={{ color: 'oklch(72% 0.18 65)' }}>{item.network}</span></>}
                  </p>
                  {item.content_type === 'tv' && item.current_season != null && (
                    <div className="mt-2">
                      {(() => {
                        const seen = item.current_episode ?? 0
                        const aired = airedCounts[item.id] ?? seen
                        const seasonTotal = item.season_episode_count ?? aired
                        const unreleased = Math.max(0, seasonTotal - aired)
                        const season = item.current_season
                        const onLatest = season >= (item.total_seasons ?? season)
                        const airDay = airDays[item.id]
                        const released = allReleased[item.id]
                        return (
                          <>
                            <div style={{ width: '100%', height: '0.1875rem', borderRadius: '0.125rem', background: 'rgba(255,255,255,0.08)', overflow: 'hidden', display: 'flex' }}>
                              <div style={{ height: '100%', width: `${seasonTotal ? (seen / seasonTotal) * 100 : 0}%`, background: 'oklch(72% 0.18 65)', flexShrink: 0 }} />
                              <div style={{ height: '100%', width: `${seasonTotal ? (Math.max(0, aired - seen) / seasonTotal) * 100 : 0}%`, background: 'oklch(72% 0.18 65 / 0.3)', flexShrink: 0 }} />
                            </div>
                            <p style={{ color: 'rgba(240,240,245,0.6)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                              {onLatest
                                ? `S${season} · ${seen} of ${aired}`
                                : `S${season} of ${item.total_seasons} · ${seen} of ${aired}`}
                              {unreleased > 0 && airDay
                                ? <span style={{ color: 'rgba(240,240,245,0.45)' }}> · {unreleased} more · <span style={{ color: 'oklch(72% 0.18 65 / 0.85)' }}>{airDay}s</span></span>
                                : unreleased > 0
                                ? <span style={{ color: 'rgba(240,240,245,0.45)' }}> · {unreleased} coming</span>
                                : released
                                ? <span style={{ color: 'rgba(240,240,245,0.45)' }}> · All Released</span>
                                : null}
                            </p>
                          </>
                        )
                      })()}
                    </div>
                  )}
                </div>

                {/* Quick-mark button for TV shows */}
                {item.content_type === 'tv' && item.tvmaze_id && (
                  <button
                    onClick={e => { e.stopPropagation(); openQuickMark(item) }}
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
              </button>
            </SwipeToDelete>
          ))}
        </div>
      )}

      {/* Watched list */}
      {!loading && tab === 'watched' && (
        <div className="flex flex-col gap-3">
          {watched.length === 0 && (
            <p className="text-center py-12" style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.9375rem' }}>
              Nothing watched yet
            </p>
          )}
          {watched.map(item => {
            const rating = ratings[`${item.content_id}:${item.content_type}`] as Rating | undefined
            return (
              <SwipeToDelete key={item.id} onDelete={() => removeItem(item.id)}>
                <button
                  onClick={() => navigate(`/detail/${item.content_type}/${item.content_id}`)}
                  className="w-full flex items-center gap-3 text-left"
                  style={{ background: '#16161f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '0.75rem', padding: '0.75rem' }}
                >
                  <Poster path={item.poster_path} title={item.title ?? item.content_id} />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate" style={{ color: '#f0f0f5', fontSize: '0.9375rem' }}>{item.title ?? item.content_id}</p>
                    <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem', marginTop: '0.125rem' }}>
                      {item.content_type === 'tv' ? 'TV' : 'Movie'}
                    </p>
                  </div>
                  {rating && <RatingBadge rating={rating} />}
                </button>
              </SwipeToDelete>
            )
          })}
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
