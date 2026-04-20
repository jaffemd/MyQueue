import { useEffect, useRef, useState } from 'react'
import { tmdb, POSTER_THUMB } from '../../lib/tmdb'
import { useWatchlistContext } from '../../hooks/WatchlistContext'

interface AddModalProps {
  open: boolean
  onClose: () => void
}

const NETWORKS = [
  'Netflix', 'HBO/Max', 'Hulu', 'Apple TV+', 'Disney+',
  'Prime Video', 'Peacock', 'Paramount+', 'AMC+', 'Showtime',
  'Starz', 'Live TV/Cable', 'Other',
]

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

interface SearchResult {
  id: number
  media_type: 'movie' | 'tv' | 'person'
  title?: string
  name?: string
  release_date?: string
  first_air_date?: string
  poster_path: string | null
}

interface TMDBSeason {
  season_number: number
  episode_count: number
  name: string
}

interface SelectedItem extends SearchResult {
  runtime?: number
  number_of_seasons?: number
  number_of_episodes?: number
  seasons?: TMDBSeason[]
}

export function AddModal({ open, onClose }: AddModalProps) {
  const { addItem } = useWatchlistContext()
  const [step, setStep] = useState<'search' | 'configure'>('search')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [selected, setSelected] = useState<SelectedItem | null>(null)

  // Configure state
  const [network, setNetwork] = useState('')
  const [currentSeason, setCurrentSeason] = useState(1)
  const [customSeason, setCustomSeason] = useState('')
  const [currentEpisode, setCurrentEpisode] = useState('')
  const [airDay, setAirDay] = useState('')

  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (open && step === 'search') {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [open, step])

  useEffect(() => {
    if (!open) {
      setStep('search')
      setQuery('')
      setResults([])
      setSelected(null)
      setNetwork('')
      setCurrentSeason(1)
      setCustomSeason('')
      setCurrentEpisode('')
      setAirDay('')
    }
  }, [open])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!query.trim()) { setResults([]); return }

    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const data = await tmdb.search(query)
        setResults((data.results ?? []).filter((r: SearchResult) => r.media_type !== 'person').slice(0, 10))
      } finally {
        setSearching(false)
      }
    }, 300)

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [query])

  const handleSelect = async (item: SearchResult) => {
    const detail = item.media_type === 'movie'
      ? await tmdb.movie(item.id)
      : await tmdb.tv(item.id)

    setSelected({
      ...item,
      runtime: detail.runtime,
      number_of_seasons: detail.number_of_seasons,
      number_of_episodes: detail.number_of_episodes,
      seasons: detail.seasons,
    })

    // Pre-fill defaults for TV shows
    if (item.media_type === 'tv') {
      const regularSeasons = (detail.seasons ?? []).filter((s: TMDBSeason) => s.season_number > 0)
      const latestSeason = regularSeasons.length > 0
        ? regularSeasons[regularSeasons.length - 1].season_number
        : 1
      setCurrentSeason(latestSeason)

      // Try to get air day from TVMaze
      try {
        const imdbId = detail.external_ids?.imdb_id
        if (imdbId) {
          const { tvmaze } = await import('../../lib/tvmaze')
          const tvShow = await tvmaze.lookupByImdb(imdbId).catch(() => null)
          if (tvShow?.schedule?.days?.length > 0) {
            const day = tvShow.schedule.days[0] as string
            // Map full day name to 3-letter abbrev
            const abbrev: Record<string, string> = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' }
            setAirDay(abbrev[day] ?? '')
          }
        }
      } catch { /* non-fatal */ }
    }

    setCurrentEpisode('')
    setStep('configure')
  }

  const handleAdd = async () => {
    if (!selected) return

    const regularSeasons = (selected.seasons ?? []).filter(s => s.season_number > 0)
    const episodesSeen = regularSeasons
      .filter(s => s.season_number < currentSeason)
      .reduce((sum, s) => sum + s.episode_count, 0)
      + (currentEpisode ? parseInt(currentEpisode) : 0)
    const selectedSeason = regularSeasons.find(s => s.season_number === currentSeason)

    await addItem({
      tmdbId: selected.id,
      contentType: selected.media_type as 'movie' | 'tv',
      title: selected.title ?? selected.name ?? '',
      network: network || null,
      episodesSeen,
      totalEpisodes: selected.number_of_episodes ?? null,
      currentSeason: selected.media_type === 'tv' ? currentSeason : null,
      currentEpisode: selected.media_type === 'tv' ? (currentEpisode ? parseInt(currentEpisode) : 0) : null,
      seasonEpisodeCount: selectedSeason?.episode_count ?? null,
      totalSeasons: selected.number_of_seasons ?? null,
      airDay: airDay || null,
      posterPath: selected.poster_path,
    })
    onClose()
  }

  if (!open) return null

  const title = selected?.title ?? selected?.name ?? ''
  const year = selected?.release_date?.slice(0, 4) ?? selected?.first_air_date?.slice(0, 4)

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40"
        style={{ background: 'rgba(0,0,0,0.7)' }}
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 flex flex-col"
        style={{
          background: '#16161f',
          borderRadius: '1.25rem 1.25rem 0 0',
          border: '1px solid rgba(255,255,255,0.07)',
          maxHeight: '92vh',
          paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.25rem)',
        }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-2 flex-shrink-0">
          <div style={{ width: '2.25rem', height: '0.25rem', borderRadius: '0.125rem', background: 'rgba(255,255,255,0.2)' }} />
        </div>

        {step === 'search' ? (
          <SearchStep
            inputRef={inputRef}
            query={query}
            setQuery={setQuery}
            results={results}
            searching={searching}
            onSelect={handleSelect}
          />
        ) : (
          <ConfigureStep
            selected={selected!}
            title={title}
            year={year}
            network={network}
            setNetwork={setNetwork}
            currentSeason={currentSeason}
            setCurrentSeason={(s) => { setCurrentSeason(s); setCurrentEpisode('') }}
            customSeason={customSeason}
            setCustomSeason={setCustomSeason}
            currentEpisode={currentEpisode}
            setCurrentEpisode={setCurrentEpisode}
            airDay={airDay}
            setAirDay={setAirDay}
            onBack={() => setStep('search')}
            onAdd={handleAdd}
          />
        )}
      </div>
    </>
  )
}

function SearchStep({
  inputRef, query, setQuery, results, searching, onSelect,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>
  query: string
  setQuery: (q: string) => void
  results: SearchResult[]
  searching: boolean
  onSelect: (item: SearchResult) => void
}) {
  return (
    <div className="flex flex-col flex-1 min-h-0 px-5">
      <h2 className="font-extrabold mb-4 flex-shrink-0" style={{ color: '#f0f0f5', fontSize: '1.0625rem', letterSpacing: '-0.3px' }}>
        Add to Watchlist
      </h2>

      {/* Search input */}
      <div className="relative flex-shrink-0 mb-4">
        <input
          ref={inputRef}
          type="text"
          placeholder="Search movies & TV shows..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="w-full px-4 py-3 rounded-xl text-sm outline-none"
          style={{
            background: '#1e1e2a',
            border: '1px solid rgba(255,255,255,0.07)',
            color: '#f0f0f5',
            fontSize: '1rem',
          }}
        />
        {searching && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="w-4 h-4 rounded-full border-2 animate-spin"
              style={{ borderColor: 'oklch(72% 0.18 65)', borderTopColor: 'transparent' }} />
          </div>
        )}
      </div>

      {/* Results */}
      <div className="overflow-y-auto flex-1">
        {results.map(item => {
          const title = item.title ?? item.name ?? ''
          const year = item.release_date?.slice(0, 4) ?? item.first_air_date?.slice(0, 4)
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item)}
              className="w-full flex items-center gap-3 text-left py-3"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
            >
              <div style={{ width: '2.5rem', height: '3.75rem', borderRadius: '0.375rem', flexShrink: 0, overflow: 'hidden', background: '#262635' }}>
                {item.poster_path ? (
                  <img src={`${POSTER_THUMB}${item.poster_path}`} alt={title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center" style={{ color: 'rgba(240,240,245,0.28)' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18 4H6C4.9 4 4 4.9 4 6v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 11.5v-7l6 3.5-6 3.5z"/>
                    </svg>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold truncate" style={{ color: '#f0f0f5', fontSize: '0.9375rem' }}>{title}</p>
                <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem', marginTop: '0.125rem' }}>
                  {year && `${year} · `}
                  <span style={{
                    background: 'oklch(72% 0.18 65 / 0.18)',
                    color: 'oklch(72% 0.18 65)',
                    borderRadius: '0.25rem',
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    padding: '0.0625rem 0.3rem',
                  }}>
                    {item.media_type === 'movie' ? 'Movie' : 'TV'}
                  </span>
                </p>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(240,240,245,0.28)" strokeWidth="2" strokeLinecap="round">
                <path d="M9 18l6-6-6-6"/>
              </svg>
            </button>
          )
        })}
        {!searching && query && results.length === 0 && (
          <p className="text-center py-8" style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.9375rem' }}>No results found</p>
        )}
      </div>
    </div>
  )
}

function ConfigureStep({
  selected, title, year, network, setNetwork,
  currentSeason, setCurrentSeason, customSeason, setCustomSeason,
  currentEpisode, setCurrentEpisode,
  airDay, setAirDay, onBack, onAdd,
}: {
  selected: SelectedItem
  title: string
  year?: string
  network: string
  setNetwork: (n: string) => void
  currentSeason: number
  setCurrentSeason: (s: number) => void
  customSeason: string
  setCustomSeason: (s: string) => void
  currentEpisode: string
  setCurrentEpisode: (e: string) => void
  airDay: string
  setAirDay: (d: string) => void
  onBack: () => void
  onAdd: () => void
}) {
  const isTV = selected.media_type === 'tv'
  const regularSeasons = (selected.seasons ?? []).filter(s => s.season_number > 0)
  const selectedSeason = regularSeasons.find(s => s.season_number === currentSeason)

  return (
    <div className="flex flex-col flex-1 min-h-0 px-5">
      {/* Back + title */}
      <div className="flex items-center gap-3 mb-5 flex-shrink-0">
        <button onClick={onBack} style={{ color: 'oklch(72% 0.18 65)', fontSize: '0.9375rem' }}>← Back</button>
      </div>

      <div className="overflow-y-auto flex-1 pb-4">
        {/* Show info */}
        <div className="flex items-center gap-3 mb-6">
          <div style={{ width: '3.25rem', height: '4.875rem', borderRadius: '0.5rem', flexShrink: 0, overflow: 'hidden', background: '#262635' }}>
            {selected.poster_path ? (
              <img src={`${POSTER_THUMB}${selected.poster_path}`} alt={title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : null}
          </div>
          <div>
            <p className="font-extrabold" style={{ color: '#f0f0f5', fontSize: '1.0625rem', letterSpacing: '-0.3px' }}>{title}</p>
            <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
              {year} · {isTV ? 'TV Series' : 'Movie'}
              {!isTV && selected.runtime ? ` · ${selected.runtime}m` : ''}
            </p>
          </div>
        </div>

        {/* Network picker */}
        <p className="mb-2 font-bold" style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.75rem', letterSpacing: '0.7px', textTransform: 'uppercase' }}>Where to Watch</p>
        <div className="flex flex-wrap gap-2 mb-6">
          {NETWORKS.map(n => (
            <button
              key={n}
              onClick={() => setNetwork(network === n ? '' : n)}
              className="px-3 py-1.5 rounded-lg font-semibold text-sm"
              style={{
                background: network === n ? 'oklch(72% 0.18 65 / 0.18)' : '#1e1e2a',
                border: `1px solid ${network === n ? 'oklch(72% 0.18 65 / 0.5)' : 'rgba(255,255,255,0.07)'}`,
                color: network === n ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.7)',
                fontSize: '0.875rem',
              }}
            >
              {n}
            </button>
          ))}
        </div>

        {/* TV-only fields */}
        {isTV && (
          <>
            <p className="mb-2 font-bold" style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.75rem', letterSpacing: '0.7px', textTransform: 'uppercase' }}>Progress</p>

            {/* Season picker */}
            <>
              <p className="mb-1.5" style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem' }}>Season</p>
              <div className="flex flex-wrap gap-2 mb-4">
                {regularSeasons.map(s => (
                  <button
                    key={s.season_number}
                    onClick={() => { setCurrentSeason(s.season_number); setCustomSeason('') }}
                    className="px-3 py-1.5 rounded-lg font-semibold"
                    style={{
                      background: currentSeason === s.season_number && !customSeason ? 'oklch(72% 0.18 65 / 0.18)' : '#1e1e2a',
                      border: `1px solid ${currentSeason === s.season_number && !customSeason ? 'oklch(72% 0.18 65 / 0.5)' : 'rgba(255,255,255,0.07)'}`,
                      color: currentSeason === s.season_number && !customSeason ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.7)',
                      fontSize: '0.875rem',
                    }}
                  >
                    S{s.season_number}
                  </button>
                ))}
                {/* Other option */}
                <button
                  onClick={() => setCustomSeason(customSeason ? '' : String(currentSeason))}
                  className="px-3 py-1.5 rounded-lg font-semibold"
                  style={{
                    background: customSeason ? 'oklch(72% 0.18 65 / 0.18)' : '#1e1e2a',
                    border: `1px solid ${customSeason ? 'oklch(72% 0.18 65 / 0.5)' : 'rgba(255,255,255,0.07)'}`,
                    color: customSeason ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.7)',
                    fontSize: '0.875rem',
                  }}
                >
                  Other
                </button>
              </div>
              {customSeason !== undefined && customSeason !== '' && (
                <input
                  type="number"
                  min="1"
                  value={customSeason}
                  onChange={e => {
                    setCustomSeason(e.target.value)
                    if (e.target.value) setCurrentSeason(parseInt(e.target.value))
                  }}
                  placeholder="Season number"
                  className="w-full mb-4 px-3 py-2.5 rounded-xl outline-none"
                  style={{ background: '#1e1e2a', border: '1px solid rgba(255,255,255,0.07)', color: '#f0f0f5', fontSize: '1rem' }}
                />
              )}
            </>

            {/* Episode within season */}
            <div className="mb-6">
              <label style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem' }}>
                Episode watched up to
                {selectedSeason ? ` (${selectedSeason.episode_count} in S${currentSeason})` : ''}
              </label>
              <input
                type="number"
                min="0"
                max={selectedSeason?.episode_count}
                value={currentEpisode}
                onChange={e => setCurrentEpisode(e.target.value)}
                placeholder="0"
                className="w-full mt-1 px-3 py-2.5 rounded-xl outline-none"
                style={{ background: '#1e1e2a', border: '1px solid rgba(255,255,255,0.07)', color: '#f0f0f5', fontSize: '1rem' }}
              />
            </div>

            <p className="mb-2 font-bold" style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.75rem', letterSpacing: '0.7px', textTransform: 'uppercase' }}>Air Day</p>
            <div className="flex gap-2 flex-wrap mb-6">
              {DAYS.map(d => (
                <button
                  key={d}
                  onClick={() => setAirDay(airDay === d ? '' : d)}
                  className="px-3 py-1.5 rounded-lg font-semibold"
                  style={{
                    background: airDay === d ? 'oklch(72% 0.18 65 / 0.18)' : '#1e1e2a',
                    border: `1px solid ${airDay === d ? 'oklch(72% 0.18 65 / 0.5)' : 'rgba(255,255,255,0.07)'}`,
                    color: airDay === d ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.7)',
                    fontSize: '0.875rem',
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Add button */}
      <button
        onClick={onAdd}
        className="w-full py-4 rounded-xl font-bold flex-shrink-0"
        style={{
          background: 'oklch(72% 0.18 65)',
          color: '#000',
          fontSize: '1rem',
          boxShadow: '0 0 1.25rem oklch(72% 0.18 65 / 0.4)',
          marginTop: '0.75rem',
        }}
      >
        Add {title}
      </button>
    </div>
  )
}
