import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { tmdb, POSTER_BASE } from '../../lib/tmdb'
import { useWatchlistContext } from '../../hooks/WatchlistContext'
import { useEpisodeProgress } from '../../hooks/useEpisodeProgress'
import { RatingSheet } from '../../components/RatingSheet'
import { getEpisodes } from '../../lib/tvmazeCache'
import type { TVMazeEpisode } from '../../lib/tvmazeCache'

interface TMDBDetail {
  id: number
  title?: string
  name?: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date?: string
  first_air_date?: string
  runtime?: number
  number_of_seasons?: number
  number_of_episodes?: number
  vote_average: number
  genres: { id: number; name: string }[]
  credits: {
    cast: { id: number; name: string; profile_path: string | null; character: string }[]
  }
  'watch/providers'?: {
    results?: {
      US?: {
        flatrate?: { provider_id: number; provider_name: string; logo_path: string }[]
        free?: { provider_id: number; provider_name: string; logo_path: string }[]
        ads?: { provider_id: number; provider_name: string; logo_path: string }[]
      }
    }
  }
}

export function DetailScreen() {
  const { type, id } = useParams<{ type: string; id: string }>()
  const navigate = useNavigate()
  const [detail, setDetail] = useState<TMDBDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const [ratingSheetOpen, setRatingSheetOpen] = useState(false)
  const [currentRating, setCurrentRating] = useState<'loved' | 'liked' | 'disliked' | null>(null)
  const [tvEpisodes, setTvEpisodes] = useState<TVMazeEpisode[]>([])
  const [openSeasons, setOpenSeasons] = useState<Set<number>>(new Set())
  const { addItem, markWatched, saveRating, removeRating, getRating, isInWatchlist } = useWatchlistContext()
  const { isWatched, getEpisodeRating, markEpisodeWatched, rateEpisode, unmarkEpisode } =
    useEpisodeProgress(detail ? String(detail.id) : undefined)

  useEffect(() => {
    if (!id || !type) return
    getRating(id, type as 'movie' | 'tv').then(r => setCurrentRating(r))
  }, [id, type])

  useEffect(() => {
    if (!id || !type) return
    setLoading(true)
    setDetail(null)
    setTvEpisodes([])
    setOpenSeasons(new Set())
    const fetch = type === 'movie' ? tmdb.movie(Number(id)) : tmdb.tv(Number(id))
    fetch.then(async data => {
      setDetail(data)
      setLoading(false)
      // Load TVMaze episodes for TV shows
      if (type === 'tv') {
        const tvmazeId = data.external_ids?.imdb_id
          ? await import('../../lib/tvmaze').then(m => m.tvmaze.lookupByImdb(data.external_ids.imdb_id))
              .then((s: any) => s?.id ? String(s.id) : null).catch(() => null)
          : null
        if (tvmazeId) {
          const eps = await getEpisodes(tvmazeId).catch(() => [] as TVMazeEpisode[])
          setTvEpisodes(eps)
          // Default open the current season
          const currentSeason = isInWatchlist(String(data.id), 'tv')?.current_season ?? 1
          setOpenSeasons(new Set([currentSeason]))
        }
      }
    })
  }, [id, type])

  const watchlistEntry = detail ? isInWatchlist(String(detail.id), type as 'movie' | 'tv') : null

  const handleAddToWatchlist = async () => {
    if (!detail || !type) return
    await addItem({
      tmdbId: detail.id,
      contentType: type as 'movie' | 'tv',
      title: detail.title ?? detail.name ?? '',
      network: null,
      episodesSeen: 0,
      totalEpisodes: null,
      airDay: null,
      posterPath: detail.poster_path,
      currentSeason: type === 'tv' ? 1 : null,
      currentEpisode: null,
      seasonEpisodeCount: null,
      totalSeasons: detail.number_of_seasons ?? null,
    })
  }

  const handleMarkWatched = async () => {
    if (!detail || !type) return
    await markWatched(String(detail.id), type as 'movie' | 'tv', detail.title ?? detail.name ?? '')
    setRatingSheetOpen(true)
  }

  const handleRate = async (rating: 'loved' | 'liked' | 'disliked') => {
    if (!detail || !type) return
    if (currentRating === rating) {
      await removeRating(String(detail.id), type as 'movie' | 'tv')
      setCurrentRating(null)
    } else {
      await saveRating(String(detail.id), type as 'movie' | 'tv', rating)
      setCurrentRating(rating)
    }
    setRatingSheetOpen(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0d0d14' }}>
        <div className="w-8 h-8 rounded-full border-2 animate-spin"
          style={{ borderColor: 'oklch(72% 0.18 65)', borderTopColor: 'transparent' }} />
      </div>
    )
  }

  if (!detail) return null

  const title = detail.title ?? detail.name ?? ''
  const year = (detail.release_date ?? detail.first_air_date ?? '').slice(0, 4)
  const meta = type === 'movie'
    ? detail.runtime ? `${detail.runtime}m` : ''
    : detail.number_of_seasons ? `${detail.number_of_seasons} season${detail.number_of_seasons !== 1 ? 's' : ''}` : ''

  const providers = detail['watch/providers']?.results?.US
  const watchOptions = [
    ...(providers?.flatrate ?? []),
    ...(providers?.free ?? []),
    ...(providers?.ads ?? []),
  ].filter((p, i, arr) => arr.findIndex(x => x.provider_id === p.provider_id) === i).slice(0, 8)

  const cast = detail.credits?.cast?.slice(0, 8) ?? []

  const OVERVIEW_LIMIT = 180
  const longOverview = detail.overview.length > OVERVIEW_LIMIT

  return (
    <div style={{ background: '#0d0d14', minHeight: '100vh', paddingBottom: '2rem' }}>
      {/* Hero poster */}
      <div style={{ position: 'relative', height: '14.375rem', overflow: 'hidden' }}>
        {detail.poster_path ? (
          <img
            src={`${POSTER_BASE}${detail.poster_path}`}
            alt={title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', background: '#16161f' }} />
        )}
        {/* Gradient overlay */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to bottom, rgba(13,13,20,0.2) 30%, #0d0d14 100%)',
        }} />
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          style={{
            position: 'absolute', top: '1rem', left: '1rem',
            width: '2.5rem', height: '2.5rem', borderRadius: '50%',
            background: 'rgba(13,13,20,0.7)', backdropFilter: 'blur(12px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f0f0f5" strokeWidth="2.5" strokeLinecap="round">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>
      </div>

      <div className="px-5">
        {/* Title + meta */}
        <h1 style={{ color: '#f0f0f5', fontSize: '1.625rem', fontWeight: 800, letterSpacing: '-0.5px', marginTop: '0.75rem', lineHeight: 1.15 }}>
          {title}
        </h1>
        <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.875rem', marginTop: '0.375rem' }}>
          {year}{meta ? ` · ${meta}` : ''}
          {detail.vote_average > 0 && (
            <span style={{ marginLeft: '0.5rem' }}>★ {detail.vote_average.toFixed(1)}</span>
          )}
        </p>

        {/* Genre chips */}
        {detail.genres.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {detail.genres.map(g => (
              <span key={g.id} style={{
                background: 'oklch(72% 0.18 65 / 0.18)',
                color: 'oklch(72% 0.18 65)',
                borderRadius: '0.375rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                padding: '0.1875rem 0.5625rem',
              }}>
                {g.name}
              </span>
            ))}
          </div>
        )}

        {/* Synopsis */}
        {detail.overview ? (
          <div className="mt-4">
            <p style={{ color: 'rgba(240,240,245,0.75)', fontSize: '0.8125rem', lineHeight: 1.65 }}>
              {expanded || !longOverview ? detail.overview : `${detail.overview.slice(0, OVERVIEW_LIMIT)}…`}
            </p>
            {longOverview && (
              <button
                onClick={() => setExpanded(e => !e)}
                style={{ color: 'oklch(72% 0.18 65)', fontSize: '0.8125rem', fontWeight: 600, marginTop: '0.25rem' }}
              >
                {expanded ? 'Less' : 'More'}
              </button>
            )}
          </div>
        ) : null}

        {/* Where to Watch */}
        {watchOptions.length > 0 && (
          <div className="mt-5">
            <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase', marginBottom: '0.625rem' }}>
              Where to Watch
            </p>
            <div className="flex flex-wrap gap-2">
              {watchOptions.map(p => (
                <div key={p.provider_id} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg"
                  style={{ background: '#1e1e2a', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <img
                    src={`https://image.tmdb.org/t/p/w45${p.logo_path}`}
                    alt={p.provider_name}
                    style={{ width: '1.125rem', height: '1.125rem', borderRadius: '0.25rem' }}
                  />
                  <span style={{ color: '#f0f0f5', fontSize: '0.8125rem', fontWeight: 600 }}>{p.provider_name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cast */}
        {cast.length > 0 && (
          <div className="mt-5">
            <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase', marginBottom: '0.625rem' }}>
              Cast
            </p>
            <div className="flex gap-3 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
              {cast.map(person => (
                <div key={person.id} className="flex flex-col items-center flex-shrink-0" style={{ width: '3.5rem' }}>
                  <div style={{
                    width: '3rem', height: '3rem', borderRadius: '50%', overflow: 'hidden',
                    background: '#262635', flexShrink: 0,
                  }}>
                    {person.profile_path ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w185${person.profile_path}`}
                        alt={person.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center"
                        style={{ color: 'rgba(240,240,245,0.28)', fontSize: '0.875rem', fontWeight: 700 }}>
                        {person.name[0]}
                      </div>
                    )}
                  </div>
                  <p className="text-center mt-1 truncate w-full" style={{ color: 'rgba(240,240,245,0.6)', fontSize: '0.6875rem' }}>
                    {person.name.split(' ')[0]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-3 mt-6">
          {!watchlistEntry || watchlistEntry.status === 'watched' ? (
            <button
              onClick={handleAddToWatchlist}
              disabled={!!watchlistEntry}
              className="flex-1 py-3.5 rounded-xl font-bold"
              style={{
                background: '#1e1e2a',
                border: '1px solid rgba(255,255,255,0.07)',
                color: watchlistEntry ? 'rgba(240,240,245,0.3)' : '#f0f0f5',
                fontSize: '0.9375rem',
              }}
            >
              {watchlistEntry ? 'In Watchlist' : '+ Watchlist'}
            </button>
          ) : (
            <button
              disabled
              className="flex-1 py-3.5 rounded-xl font-bold"
              style={{ background: '#1e1e2a', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(240,240,245,0.3)', fontSize: '0.9375rem' }}
            >
              In Watchlist
            </button>
          )}
          {type === 'tv' && tvEpisodes.length > 0 ? (
            <div className="flex-1 py-3.5 rounded-xl font-bold flex items-center justify-center"
              style={{ background: '#1e1e2a', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(240,240,245,0.4)', fontSize: '0.9375rem' }}>
              Track by episode ↓
            </div>
          ) : (
            <button
              onClick={handleMarkWatched}
              disabled={watchlistEntry?.status === 'watched'}
              className="flex-1 py-3.5 rounded-xl font-bold"
              style={{
                background: watchlistEntry?.status === 'watched' ? '#1e1e2a' : 'oklch(72% 0.18 65)',
                color: watchlistEntry?.status === 'watched' ? 'rgba(240,240,245,0.3)' : '#000',
                fontSize: '0.9375rem',
                boxShadow: watchlistEntry?.status === 'watched' ? 'none' : '0 0 1.25rem oklch(72% 0.18 65 / 0.35)',
                border: '1px solid rgba(255,255,255,0.07)',
              }}
            >
              {watchlistEntry?.status === 'watched' ? 'Watched ✓' : 'Mark Watched'}
            </button>
          )}
        </div>

        {/* My Rating */}
        <div className="mt-6">
          <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase', marginBottom: '0.625rem' }}>
            My Rating
          </p>
          <div className="flex gap-2">
            {(['loved', 'liked', 'disliked'] as const).map((r, i) => {
              const labels = ['Loved it 👍👍', 'Liked it 👍', "Didn't like 👎"]
              const isActive = currentRating === r
              return (
                <button
                  key={r}
                  onClick={() => handleRate(r)}
                  className="flex-1 py-2.5 rounded-xl font-semibold"
                  style={{
                    background: isActive ? 'oklch(72% 0.18 65 / 0.18)' : '#1e1e2a',
                    border: `1px solid ${isActive ? 'oklch(72% 0.18 65 / 0.5)' : 'rgba(255,255,255,0.07)'}`,
                    color: isActive ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.7)',
                    fontSize: '0.8125rem',
                  }}
                >
                  {labels[i]}
                </button>
              )
            })}
          </div>
        </div>

      {/* Episode list for TV shows */}
      {type === 'tv' && tvEpisodes.length > 0 && (() => {
          const today = new Date().toISOString().slice(0, 10)
          const seasons = [...new Set(tvEpisodes.map(e => e.season))].filter(s => s > 0).sort((a, b) => a - b)
          return (
            <div className="mt-6">
              <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                Episodes
              </p>
              {seasons.map(season => {
                const eps = tvEpisodes.filter(e => e.season === season)
                const aired = eps.filter(e => e.airdate && e.airdate <= today)
                const watchedCount = aired.filter(e => isWatched(String(e.id))).length
                const isOpen = openSeasons.has(season)
                return (
                  <div key={season} style={{ marginBottom: '0.5rem' }}>
                    {/* Season header */}
                    <button
                      onClick={() => setOpenSeasons(prev => {
                        const next = new Set(prev)
                        isOpen ? next.delete(season) : next.add(season)
                        return next
                      })}
                      className="w-full flex items-center justify-between py-3"
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
                    >
                      <div className="flex items-center gap-2">
                        <span style={{ color: '#f0f0f5', fontWeight: 700, fontSize: '0.9375rem' }}>Season {season}</span>
                        <span style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.8125rem' }}>{watchedCount}/{aired.length} watched</span>
                      </div>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(240,240,245,0.4)" strokeWidth="2" strokeLinecap="round"
                        style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                        <path d="M6 9l6 6 6-6"/>
                      </svg>
                    </button>

                    {/* Episode rows */}
                    {isOpen && (
                      <div>
                        {eps.map(ep => {
                          const hasAired = ep.airdate && ep.airdate <= today
                          const watched = isWatched(String(ep.id))
                          const epRating = getEpisodeRating(String(ep.id))
                          const EP_RATINGS = [
                            { v: 'loved' as const, e: '👍👍' },
                            { v: 'liked' as const, e: '👍' },
                            { v: 'disliked' as const, e: '👎' },
                          ]
                          return (
                            <div
                              key={ep.id}
                              className="py-3"
                              style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', opacity: hasAired ? 1 : 0.4 }}
                            >
                              <div className="flex items-center gap-3">
                                {/* Checkbox */}
                                <button
                                  disabled={!hasAired}
                                  onClick={() => {
                                    if (watched) {
                                      unmarkEpisode(String(ep.id))
                                    } else {
                                      markEpisodeWatched(
                                        String(ep.id), ep.season, ep.number ?? 0,
                                        detail?.['number_of_episodes'] ?? null,
                                        () => setRatingSheetOpen(true),
                                        undefined,
                                        ep.name
                                      )
                                    }
                                  }}
                                  style={{
                                    width: '1.375rem', height: '1.375rem', borderRadius: '50%', flexShrink: 0,
                                    background: watched ? 'oklch(72% 0.18 65)' : 'transparent',
                                    border: `2px solid ${watched ? 'oklch(72% 0.18 65)' : 'rgba(255,255,255,0.2)'}`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  }}
                                >
                                  {watched && (
                                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3" strokeLinecap="round">
                                      <polyline points="20 6 9 17 4 12"/>
                                    </svg>
                                  )}
                                </button>
                                <div className="flex-1 min-w-0">
                                  <p style={{ color: watched ? 'rgba(240,240,245,0.5)' : '#f0f0f5', fontSize: '0.875rem', fontWeight: 600 }}>
                                    {ep.number}. {ep.name}
                                  </p>
                                  {ep.airdate && (
                                    <p style={{ color: 'rgba(240,240,245,0.35)', fontSize: '0.75rem', marginTop: '0.125rem' }}>
                                      {hasAired
                                        ? new Date(ep.airdate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                                        : `Airs ${new Date(ep.airdate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
                                    </p>
                                  )}
                                </div>
                              </div>
                              {/* Inline episode rating (only when watched) */}
                              {watched && (
                                <div className="flex gap-1.5 mt-2 ml-9">
                                  {EP_RATINGS.map(r => (
                                    <button
                                      key={r.v}
                                      onClick={() => rateEpisode(String(ep.id), epRating === r.v ? null : r.v)}
                                      style={{
                                        padding: '0.25rem 0.625rem',
                                        borderRadius: '0.5rem',
                                        fontSize: '0.75rem',
                                        background: epRating === r.v ? 'oklch(72% 0.18 65 / 0.2)' : 'rgba(255,255,255,0.05)',
                                        border: `1px solid ${epRating === r.v ? 'oklch(72% 0.18 65 / 0.5)' : 'rgba(255,255,255,0.07)'}`,
                                        color: epRating === r.v ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.4)',
                                      }}
                                    >
                                      {r.e}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )
        })()}
      </div>

      <RatingSheet
        open={ratingSheetOpen}
        title={detail?.title ?? detail?.name ?? ''}
        onRate={handleRate}
        onSkip={() => setRatingSheetOpen(false)}
      />
    </div>
  )
}
