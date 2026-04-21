import { useState } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { useWatchlist } from './hooks/useWatchlist'
import { WatchlistContext } from './hooks/WatchlistContext'
import { AuthScreen } from './screens/auth/AuthScreen'
import { TabBar } from './components/TabBar'
import { HomeScreen } from './screens/home/HomeScreen'
import { WatchlistScreen } from './screens/watchlist/WatchlistScreen'
import { FeedScreen } from './screens/feed/FeedScreen'
import { ProfileScreen } from './screens/profile/ProfileScreen'
import { DetailScreen } from './screens/detail/DetailScreen'
import { FriendProfileScreen } from './screens/friend-profile/FriendProfileScreen'
import { AddModal } from './screens/add/AddModal'

function AppRoutes() {
  const { user, loading } = useAuth()
  const watchlist = useWatchlist()
  const [addOpen, setAddOpen] = useState(false)
  const location = useLocation()

  // Public routes bypass auth entirely
  if (location.pathname.startsWith('/friend/')) {
    return (
      <div style={{ background: '#0d0d14', minHeight: '100vh' }}>
        <Routes>
          <Route path="/friend/:id" element={<FriendProfileScreen />} />
        </Routes>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0d0d14' }}>
        <div className="w-8 h-8 rounded-full border-2 animate-spin"
          style={{ borderColor: 'oklch(72% 0.18 65)', borderTopColor: 'transparent' }} />
      </div>
    )
  }

  if (!user) return <AuthScreen />

  return (
    <WatchlistContext.Provider value={watchlist}>
      <div style={{ background: '#0d0d14', minHeight: '100vh', paddingBottom: 84 }}>
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/watchlist" element={<WatchlistScreen />} />
          <Route path="/feed" element={<FeedScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="/detail/:type/:id" element={<DetailScreen />} />
          <Route path="/friend/:id" element={<FriendProfileScreen />} />
        </Routes>
        <TabBar onAddClick={() => setAddOpen(true)} />
        <AddModal open={addOpen} onClose={() => setAddOpen(false)} />
      </div>
    </WatchlistContext.Provider>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
