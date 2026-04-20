import { useParams, useNavigate } from 'react-router-dom'

export function FriendProfileScreen() {
  const { id } = useParams()
  const navigate = useNavigate()

  return (
    <div className="p-5">
      <button onClick={() => navigate(-1)} style={{ color: 'oklch(72% 0.18 65)' }}>← Back</button>
      <h1 style={{ color: '#f0f0f5', fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px', marginTop: 16 }}>
        Friend ({id})
      </h1>
    </div>
  )
}
