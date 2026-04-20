import { useAuth } from '../../hooks/useAuth'

export function ProfileScreen() {
  const { user, signOut } = useAuth()

  return (
    <div className="px-5 pt-14 pb-6">
      <h1 style={{ color: '#f0f0f5', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: '1.5rem' }}>
        Profile
      </h1>
      <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.875rem', marginBottom: '2rem' }}>
        {user?.email}
      </p>
      <button
        onClick={signOut}
        className="w-full py-3.5 rounded-xl font-bold"
        style={{
          background: 'rgba(255,59,48,0.12)',
          border: '1px solid rgba(255,59,48,0.25)',
          color: '#ff3b30',
          fontSize: '0.9375rem',
        }}
      >
        Sign Out
      </button>
    </div>
  )
}
