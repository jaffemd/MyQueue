import { useRef, useState } from 'react'

interface SwipeToDeleteProps {
  onDelete: () => void
  children: React.ReactNode
}

const THRESHOLD = 72 // px to reveal delete button

export function SwipeToDelete({ onDelete, children }: SwipeToDeleteProps) {
  const [offset, setOffset] = useState(0)
  const [swiped, setSwiped] = useState(false)
  const startX = useRef(0)
  const startY = useRef(0)
  const dragging = useRef(false)
  const lockAxis = useRef<'x' | 'y' | null>(null)

  const onTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX
    startY.current = e.touches[0].clientY
    dragging.current = true
    lockAxis.current = null
  }

  const onTouchMove = (e: React.TouchEvent) => {
    if (!dragging.current) return
    const dx = e.touches[0].clientX - startX.current
    const dy = e.touches[0].clientY - startY.current

    if (!lockAxis.current) {
      lockAxis.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
    }
    if (lockAxis.current === 'y') return

    e.preventDefault()
    const clamped = Math.max(-THRESHOLD, Math.min(0, dx + (swiped ? -THRESHOLD : 0)))
    setOffset(clamped)
  }

  const onTouchEnd = () => {
    dragging.current = false
    if (lockAxis.current === 'y') return
    if (offset < -THRESHOLD / 2) {
      setOffset(-THRESHOLD)
      setSwiped(true)
    } else {
      setOffset(0)
      setSwiped(false)
    }
  }

  const handleDelete = () => {
    setOffset(0)
    setSwiped(false)
    onDelete()
  }

  const handleClose = () => {
    setOffset(0)
    setSwiped(false)
  }

  return (
    <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '0.75rem' }}>
      {/* Delete button revealed behind */}
      <div
        style={{
          position: 'absolute', right: 0, top: 0, bottom: 0,
          width: THRESHOLD,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: '#ff3b30',
          borderRadius: '0 0.75rem 0.75rem 0',
        }}
      >
        <button onClick={handleDelete} style={{ color: '#fff', fontWeight: 700, fontSize: '0.875rem' }}>
          Remove
        </button>
      </div>

      {/* Row content */}
      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClick={swiped ? handleClose : undefined}
        style={{
          transform: `translateX(${offset}px)`,
          transition: dragging.current ? 'none' : 'transform 0.2s ease',
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  )
}
