interface RatingSheetProps {
  open: boolean
  title: string
  onRate: (rating: 'loved' | 'liked' | 'disliked') => void
  onSkip: () => void
}

const OPTIONS = [
  { value: 'loved' as const, label: 'Loved it', emoji: '👍👍' },
  { value: 'liked' as const, label: 'Liked it', emoji: '👍' },
  { value: 'disliked' as const, label: "Didn't like", emoji: '👎' },
]

export function RatingSheet({ open, title, onRate, onSkip }: RatingSheetProps) {
  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.7)' }} onClick={onSkip} />
      <div
        className="fixed bottom-0 left-0 right-0 z-50 px-5"
        style={{
          background: '#16161f',
          borderRadius: '1.25rem 1.25rem 0 0',
          border: '1px solid rgba(255,255,255,0.07)',
          paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.5rem)',
          paddingTop: '1rem',
        }}
      >
        <div className="flex justify-center mb-5">
          <div style={{ width: '2.25rem', height: '0.25rem', borderRadius: '0.125rem', background: 'rgba(255,255,255,0.2)' }} />
        </div>
        <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem', textAlign: 'center', marginBottom: '0.25rem' }}>
          How was it?
        </p>
        <p className="font-extrabold text-center mb-5" style={{ color: '#f0f0f5', fontSize: '1.0625rem', letterSpacing: '-0.3px' }}>
          {title}
        </p>
        <div className="flex flex-col gap-2.5 mb-4">
          {OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => onRate(opt.value)}
              className="w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2"
              style={{
                background: '#1e1e2a',
                border: '1px solid rgba(255,255,255,0.07)',
                color: '#f0f0f5',
                fontSize: '1rem',
              }}
            >
              <span style={{ fontSize: '1.25rem' }}>{opt.emoji}</span>
              {opt.label}
            </button>
          ))}
        </div>
        <button
          onClick={onSkip}
          className="w-full py-2 text-center"
          style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.875rem' }}
        >
          Skip
        </button>
      </div>
    </>
  )
}
