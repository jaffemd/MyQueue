import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFeed } from '../../hooks/useFeed'
import { RatingBadge } from '../../components/RatingBadge'
type Rating = 'loved' | 'liked' | 'disliked'

const FEED_LAST_VISIT_KEY = 'myqueue_feed_last_visit'

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  if (hours < 48) return 'yesterday'
  return `${Math.floor(hours / 24)}d ago`
}

function episodeLabel(season?: number, episode?: number, episodeTitle?: string | null): string | null {
  if (!season && !episode) return null
  const se = `S${season} E${episode}`
  return episodeTitle ? `${se} · ${episodeTitle}` : se
}

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

const ACCENT_GRADIENT: Record<string, string> = {
  amber: 'linear-gradient(135deg, oklch(72% 0.18 65), oklch(60% 0.2 55))',
  indigo: 'linear-gradient(135deg, oklch(65% 0.18 265), oklch(55% 0.2 275))',
  teal: 'linear-gradient(135deg, oklch(68% 0.18 195), oklch(58% 0.2 205))',
}

export function FeedScreen() {
  const navigate = useNavigate()
  const { events, loading } = useFeed()

  useEffect(() => {
    localStorage.setItem(FEED_LAST_VISIT_KEY, new Date().toISOString())
  }, [])

  return (
    <div className="px-5 pt-14 pb-6">
      <div className="mb-6">
        <h1 style={{ color: '#f0f0f5', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.5px' }}>Feed</h1>
        <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
          What your circle is watching
        </p>
      </div>

      {loading && (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 rounded-full border-2 animate-spin"
            style={{ borderColor: 'oklch(72% 0.18 65)', borderTopColor: 'transparent' }} />
        </div>
      )}

      {!loading && events.length === 0 && (
        <div className="flex flex-col items-center py-20 gap-2">
          <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.9375rem', fontWeight: 600 }}>
            Nothing here yet
          </p>
          <p style={{ color: 'rgba(240,240,245,0.25)', fontSize: '0.8125rem', textAlign: 'center' }}>
            Add friends to see their activity
          </p>
        </div>
      )}

      {!loading && events.length > 0 && (
        <div className="flex flex-col gap-1">
          {events.map(event => {
            const title = event.metadata.title ?? 'Unknown'
            const profile = event.profile
            const displayName = profile?.display_name || profile?.username || 'Someone'
            const initials = getInitials(displayName)
            const gradient = ACCENT_GRADIENT[profile?.accent_color ?? 'amber'] ?? ACCENT_GRADIENT.amber
            const rating = event.metadata.rating as Rating | undefined
            const isFinished = event.event_type === 'finished_show'
            const epLabel = !isFinished
              ? episodeLabel(event.metadata.season, event.metadata.episode, event.metadata.episode_title)
              : null

            return (
              <button
                key={event.id}
                onClick={() => navigate(`/detail/${event.content_type}/${event.content_id}`)}
                className="w-full flex items-center gap-3 text-left py-3.5"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
              >
                {/* Avatar */}
                <div
                  className="flex items-center justify-center font-bold flex-shrink-0"
                  style={{
                    width: '2.375rem', height: '2.375rem', borderRadius: '50%',
                    background: gradient,
                    color: '#000', fontSize: '0.875rem',
                  }}
                >
                  {initials}
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <p style={{ color: '#f0f0f5', fontSize: '0.875rem', lineHeight: 1.45 }}>
                    <span style={{ fontWeight: 700 }}>{displayName}</span>
                    {' '}
                    <span style={{ color: 'rgba(240,240,245,0.55)' }}>
                      {isFinished ? 'finished' : 'watched'}
                    </span>
                    {' '}
                    <span style={{ fontWeight: 600 }}>{title}</span>
                  </p>
                  {epLabel && (
                    <p style={{ color: 'rgba(240,240,245,0.45)', fontSize: '0.8125rem', marginTop: '0.125rem' }}>
                      {epLabel}
                    </p>
                  )}
                  <p style={{ color: 'rgba(240,240,245,0.3)', fontSize: '0.75rem', marginTop: '0.125rem' }}>
                    {relativeTime(event.created_at)}
                  </p>
                </div>

                {rating && <RatingBadge rating={rating} />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
