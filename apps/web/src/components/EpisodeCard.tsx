import { useNavigate } from 'react-router-dom'

interface EpisodeCardProps {
  showName: string
  episodeLabel: string  // e.g. "S2 E4 · The One Where..."
  network: string
  airTime: string
  tmdbId: number
  posterPath: string | null
}

export function EpisodeCard({ showName, episodeLabel, network, airTime, tmdbId, posterPath }: EpisodeCardProps) {
  const navigate = useNavigate()

  return (
    <button
      onClick={() => navigate(`/detail/tv/${tmdbId}`)}
      className="w-full flex items-center gap-3 text-left"
      style={{
        background: '#16161f',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: '0.75rem',
        padding: '0.75rem',
      }}
    >
      {/* Poster */}
      <div
        style={{
          width: '2.75rem',
          height: '4rem',
          borderRadius: '0.375rem',
          flexShrink: 0,
          overflow: 'hidden',
          background: '#262635',
        }}
      >
        {posterPath ? (
          <img
            src={`https://image.tmdb.org/t/p/w92${posterPath}`}
            alt={showName}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center" style={{ color: 'rgba(240,240,245,0.28)' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18 4H6C4.9 4 4 4.9 4 6v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 11.5v-7l6 3.5-6 3.5z"/>
            </svg>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-bold truncate" style={{ color: '#f0f0f5', fontSize: '0.9375rem' }}>{showName}</p>
        <p className="truncate mt-0.5" style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem' }}>{episodeLabel}</p>
        <div className="flex items-center gap-2 mt-1.5">
          {/* Network badge */}
          <span
            style={{
              background: 'oklch(72% 0.18 65 / 0.18)',
              color: 'oklch(72% 0.18 65)',
              borderRadius: '0.25rem',
              fontSize: '0.6875rem',
              fontWeight: 700,
              padding: '0.125rem 0.4rem',
              letterSpacing: '0.3px',
            }}
          >
            {network}
          </span>
          <span style={{ color: 'rgba(240,240,245,0.28)', fontSize: '0.75rem' }}>{airTime}</span>
        </div>
      </div>
    </button>
  )
}
