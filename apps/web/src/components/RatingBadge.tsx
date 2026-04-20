import type { Rating } from '../../../packages/types'

const EMOJI: Record<Rating, string> = {
  loved: '👍👍',
  liked: '👍',
  disliked: '👎',
}

export function RatingBadge({ rating }: { rating: Rating }) {
  return (
    <span
      style={{
        background: 'rgba(13,13,20,0.8)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: '0.875rem',
        padding: '0.25rem 0.625rem',
        fontSize: '0.8125rem',
        whiteSpace: 'nowrap',
      }}
    >
      {EMOJI[rating]}
    </span>
  )
}
