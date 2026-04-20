import { NavLink, useLocation } from 'react-router-dom'

interface TabBarProps {
  onAddClick: () => void
}

export function TabBar({ onAddClick }: TabBarProps) {
  const location = useLocation()

  const isDetail = location.pathname.startsWith('/detail') || location.pathname.startsWith('/friend')
  if (isDetail) return null

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 flex items-center justify-around px-2"
      style={{
        height: '5.25rem',
        background: 'rgba(13,13,20,0.94)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderTop: '1px solid rgba(255,255,255,0.07)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <TabItem to="/" icon={<HomeIcon />} label="Home" />
      <TabItem to="/watchlist" icon={<ListIcon />} label="Watchlist" />

      {/* + button */}
      <button
        onClick={onAddClick}
        className="flex flex-col items-center justify-center"
        style={{ marginTop: '-1.25rem' }}
      >
        <div
          className="flex items-center justify-center"
          style={{
            width: '2.875rem',
            height: '2.875rem',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, oklch(78% 0.18 75), oklch(65% 0.2 55))',
            boxShadow: '0 0 1.25rem oklch(72% 0.18 65 / 0.5)',
          }}
        >
          <PlusIcon />
        </div>
      </button>

      <TabItem to="/feed" icon={<FeedIcon />} label="Feed" />
      <TabItem to="/profile" icon={<ProfileIcon />} label="Profile" />
    </nav>
  )
}

function TabItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className="flex flex-col items-center gap-1 px-3"
    >
      {({ isActive }) => (
        <>
          <span style={{ color: isActive ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.55)' }}>
            {icon}
          </span>
          <span
            className="font-semibold"
            style={{
              color: isActive ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.55)',
              fontSize: '0.875rem',
              letterSpacing: '0.3px',
            }}
          >
            {label}
          </span>
        </>
      )}
    </NavLink>
  )
}

function HomeIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  )
}

function ListIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6"/>
      <line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/>
      <line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/>
      <line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19"/>
      <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  )
}

function FeedIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 20V10"/>
      <path d="M12 20V4"/>
      <path d="M6 20v-6"/>
    </svg>
  )
}

function ProfileIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  )
}
