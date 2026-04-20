import { useState } from 'react'

export interface EpisodeToMark {
  episodeId: string
  season: number
  episode: number
  title: string
  airdate: string | null
}

interface Props {
  open: boolean
  showTitle: string
  episode: EpisodeToMark | null
  onConfirm: (rating?: 'loved' | 'liked' | 'disliked') => void
  onCancel: () => void
}

const RATINGS = [
  { value: 'loved' as const, label: 'Loved it', emoji: '👍👍' },
  { value: 'liked' as const, label: 'Liked it', emoji: '👍' },
  { value: 'disliked' as const, label: 'Meh', emoji: '👎' },
]

export function MarkEpisodeSheet({ open, showTitle, episode, onConfirm, onCancel }: Props) {
  const [rating, setRating] = useState<'loved' | 'liked' | 'disliked' | null>(null)

  if (!open || !episode) return null

  const handleConfirm = () => {
    onConfirm(rating ?? undefined)
    setRating(null)
  }

  const handleCancel = () => {
    setRating(null)
    onCancel()
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={handleCancel}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          zIndex: 50, backdropFilter: 'blur(4px)',
        }}
      />

      {/* Sheet */}
      <div
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 51,
          background: '#16161f',
          borderRadius: '1.25rem 1.25rem 0 0',
          border: '1px solid rgba(255,255,255,0.08)',
          padding: '1.25rem 1.5rem 2.5rem',
        }}
      >
        {/* Drag handle */}
        <div style={{ width: '2.5rem', height: '0.25rem', borderRadius: '0.125rem', background: 'rgba(255,255,255,0.15)', margin: '0 auto 1.25rem' }} />

        {/* Episode info */}
        <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase', marginBottom: '0.375rem' }}>
          Mark as watched
        </p>
        <p style={{ color: '#f0f0f5', fontSize: '1.0625rem', fontWeight: 700, lineHeight: 1.3, marginBottom: '0.375rem' }}>
          {showTitle}
        </p>
        <p style={{ color: 'oklch(72% 0.18 65)', fontSize: '0.9375rem', fontWeight: 600, marginBottom: '1.25rem' }}>
          S{episode.season} E{episode.episode} · {episode.title}
        </p>

        {/* Optional rating */}
        <p style={{ color: 'rgba(240,240,245,0.45)', fontSize: '0.8125rem', marginBottom: '0.625rem' }}>
          Rate this episode (optional)
        </p>
        <div className="flex gap-2 mb-5">
          {RATINGS.map(r => (
            <button
              key={r.value}
              onClick={() => setRating(prev => prev === r.value ? null : r.value)}
              className="flex-1 py-2.5 rounded-xl font-semibold"
              style={{
                background: rating === r.value ? 'oklch(72% 0.18 65 / 0.18)' : '#1e1e2a',
                border: `1px solid ${rating === r.value ? 'oklch(72% 0.18 65 / 0.5)' : 'rgba(255,255,255,0.07)'}`,
                color: rating === r.value ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.7)',
                fontSize: '0.8125rem',
              }}
            >
              {r.emoji} {r.label}
            </button>
          ))}
        </div>

        {/* Confirm */}
        <button
          onClick={handleConfirm}
          className="w-full py-3.5 rounded-xl font-bold"
          style={{
            background: 'oklch(72% 0.18 65)',
            color: '#000',
            fontSize: '0.9375rem',
            boxShadow: '0 0 1.25rem oklch(72% 0.18 65 / 0.35)',
          }}
        >
          Mark Watched
        </button>

        <button
          onClick={handleCancel}
          className="w-full py-3 mt-2 font-semibold"
          style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.9375rem' }}
        >
          Cancel
        </button>
      </div>
    </>
  )
}
