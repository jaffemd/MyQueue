import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useFriends } from '../../hooks/useFriends'
import { supabase } from '../../lib/supabase'

interface Profile {
  display_name: string | null
  username: string
  friend_code: string | null
  accent_color: string
}

const ACCENT_GRADIENT: Record<string, string> = {
  amber: 'linear-gradient(135deg, oklch(72% 0.18 65), oklch(60% 0.2 55))',
  indigo: 'linear-gradient(135deg, oklch(65% 0.18 265), oklch(55% 0.2 275))',
  teal: 'linear-gradient(135deg, oklch(68% 0.18 195), oklch(58% 0.2 205))',
}

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function Avatar({ name, accentColor, size = 40 }: { name: string; accentColor: string; size?: number }) {
  return (
    <div
      className="flex items-center justify-center font-bold flex-shrink-0"
      style={{
        width: size, height: size, borderRadius: '50%',
        background: ACCENT_GRADIENT[accentColor] ?? ACCENT_GRADIENT.amber,
        color: '#000', fontSize: size * 0.35,
      }}
    >
      {getInitials(name)}
    </div>
  )
}

export function ProfileScreen() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const { friends, pendingIncoming, loading: friendsLoading, error: friendError, setError, sendRequest, acceptRequest, declineRequest } = useFriends()

  const [profile, setProfile] = useState<Profile | null>(null)
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [showAddFriend, setShowAddFriend] = useState(false)
  const [codeInput, setCodeInput] = useState('')
  const [sending, setSending] = useState(false)
  const [addSuccess, setAddSuccess] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const codeInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!user) return
    supabase
      .from('profiles')
      .select('display_name, username, friend_code, accent_color')
      .eq('id', user.id)
      .single()
      .then(({ data }) => { if (data) setProfile(data) })
  }, [user])

  const displayName = profile?.display_name || profile?.username || user?.email?.split('@')[0] || 'You'
  const accentColor = profile?.accent_color ?? 'amber'

  const startEditName = () => {
    setNameInput(profile?.display_name ?? '')
    setEditingName(true)
    setTimeout(() => nameInputRef.current?.focus(), 50)
  }

  const saveName = async () => {
    if (!user || saving) return
    const trimmed = nameInput.trim()
    setSaving(true)
    await supabase.from('profiles').update({ display_name: trimmed || null }).eq('id', user.id)
    setProfile(p => p ? { ...p, display_name: trimmed || null } : p)
    setSaving(false)
    setEditingName(false)
  }

  const copyFriendCode = () => {
    if (!profile?.friend_code) return
    navigator.clipboard.writeText(profile.friend_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const copyProfileLink = () => {
    if (!user) return
    navigator.clipboard.writeText(`${window.location.origin}/friend/${user.id}`)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const handleAddFriend = async () => {
    if (sending || codeInput.length < 6) return
    setSending(true)
    setError(null)
    setAddSuccess(false)
    const { error } = await sendRequest(codeInput)
    setSending(false)
    if (error) {
      setError(error)
    } else {
      setAddSuccess(true)
      setCodeInput('')
      setTimeout(() => { setShowAddFriend(false); setAddSuccess(false) }, 1500)
    }
  }

  const openAddFriend = () => {
    setShowAddFriend(true)
    setCodeInput('')
    setError(null)
    setAddSuccess(false)
    setTimeout(() => codeInputRef.current?.focus(), 50)
  }

  return (
    <div className="px-5 pt-14 pb-24">
      <h1 style={{ color: '#f0f0f5', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: '1.75rem' }}>
        Profile
      </h1>

      {/* Identity card */}
      <div
        className="flex items-center gap-4 mb-5 p-4 rounded-2xl"
        style={{ background: '#16161f', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        <Avatar name={displayName} accentColor={accentColor} size={52} />
        <div className="flex-1 min-w-0">
          <p style={{ color: '#f0f0f5', fontSize: '1.0625rem', fontWeight: 700 }}>{displayName}</p>
          {profile?.username && (
            <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.8125rem', marginTop: '0.125rem' }}>
              @{profile.username}
            </p>
          )}
        </div>
        <button
          onClick={startEditName}
          style={{ padding: '0.375rem', color: 'rgba(240,240,245,0.35)' }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
      </div>

      {/* Edit name inline */}
      {editingName && (
        <div
          className="flex items-center gap-2 mb-5 px-4 py-3 rounded-2xl"
          style={{ background: '#1e1e2a', border: '1px solid rgba(255,255,255,0.1)' }}
        >
          <input
            ref={nameInputRef}
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditingName(false) }}
            placeholder="Display name"
            className="flex-1 outline-none bg-transparent"
            style={{ color: '#f0f0f5', fontSize: '0.9375rem' }}
          />
          <button onClick={() => setEditingName(false)} style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.8125rem', padding: '0.25rem 0.5rem' }}>
            Cancel
          </button>
          <button
            onClick={saveName}
            disabled={saving}
            style={{ color: saving ? 'rgba(240,240,245,0.3)' : 'oklch(72% 0.18 65)', fontSize: '0.8125rem', fontWeight: 700, padding: '0.25rem 0.5rem' }}
          >
            Save
          </button>
        </div>
      )}

      {/* Friend code */}
      {profile?.friend_code && (
        <>
        <button
          onClick={copyFriendCode}
          className="w-full mb-5 p-4 rounded-2xl text-left"
          style={{ background: '#16161f', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase', marginBottom: '0.375rem' }}>
            Friend Code
          </p>
          <div className="flex items-center justify-between">
            <p style={{ color: 'oklch(72% 0.18 65)', fontSize: '1.5rem', fontWeight: 800, letterSpacing: '0.3rem', fontFamily: 'monospace' }}>
              {profile.friend_code}
            </p>
            <p style={{ color: copied ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.3)', fontSize: '0.8125rem', fontWeight: 600, transition: 'color 0.2s' }}>
              {copied ? 'Copied!' : 'Tap to copy'}
            </p>
          </div>
        </button>

        {/* Copy profile link */}
        <button
          onClick={copyProfileLink}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl mt-2 mb-5"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={copiedLink ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.4)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/>
            <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
          </svg>
          <span style={{ color: copiedLink ? 'oklch(72% 0.18 65)' : 'rgba(240,240,245,0.4)', fontSize: '0.875rem', fontWeight: 600, transition: 'color 0.2s' }}>
            {copiedLink ? 'Link copied!' : 'Copy profile link'}
          </span>
        </button>
        </>
      )}

      {/* Friends section */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-3">
          <h2 style={{ color: '#f0f0f5', fontSize: '1.0625rem', fontWeight: 800, letterSpacing: '-0.3px' }}>
            Friends {friends.length > 0 && <span style={{ color: 'rgba(240,240,245,0.4)', fontWeight: 600, fontSize: '0.9375rem' }}>· {friends.length}</span>}
          </h2>
          <button
            onClick={openAddFriend}
            style={{
              background: 'oklch(72% 0.18 65 / 0.15)',
              color: 'oklch(72% 0.18 65)',
              borderRadius: '0.5rem',
              fontSize: '0.9375rem',
              fontWeight: 700,
              padding: '0.5rem 1.125rem',
            }}
          >
            + Add
          </button>
        </div>

        {/* Add friend panel */}
        {showAddFriend && (
          <div
            className="mb-3 p-4 rounded-2xl"
            style={{ background: '#1e1e2a', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            <p style={{ color: 'rgba(240,240,245,0.5)', fontSize: '0.8125rem', marginBottom: '0.75rem' }}>
              Enter a friend's 6-character code
            </p>
            <div className="flex gap-2">
              <input
                ref={codeInputRef}
                value={codeInput}
                onChange={e => {
                  setError(null)
                  setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                }}
                onKeyDown={e => { if (e.key === 'Enter') handleAddFriend(); if (e.key === 'Escape') setShowAddFriend(false) }}
                placeholder="ABC123"
                maxLength={6}
                className="flex-1 outline-none text-center font-mono font-bold tracking-widest"
                style={{
                  background: '#262635',
                  border: `1px solid ${friendError ? 'rgba(255,59,48,0.5)' : 'rgba(255,255,255,0.1)'}`,
                  borderRadius: '0.625rem',
                  color: '#f0f0f5',
                  fontSize: '1.125rem',
                  padding: '0.625rem',
                }}
              />
              <button
                onClick={handleAddFriend}
                disabled={sending || codeInput.length < 6}
                style={{
                  background: codeInput.length === 6 ? 'oklch(72% 0.18 65)' : 'rgba(255,255,255,0.08)',
                  color: codeInput.length === 6 ? '#000' : 'rgba(240,240,245,0.3)',
                  borderRadius: '0.625rem',
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  padding: '0.625rem 1.25rem',
                  transition: 'background 0.15s',
                }}
              >
                {sending ? '…' : addSuccess ? '✓' : 'Add'}
              </button>
            </div>
            {friendError && (
              <p style={{ color: '#ff3b30', fontSize: '0.8125rem', marginTop: '0.5rem' }}>{friendError}</p>
            )}
            {addSuccess && (
              <p style={{ color: 'oklch(72% 0.18 65)', fontSize: '0.8125rem', marginTop: '0.5rem' }}>Request sent!</p>
            )}
          </div>
        )}

        {/* Pending incoming requests */}
        {pendingIncoming.length > 0 && (
          <div className="mb-3">
            <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
              Requests
            </p>
            {pendingIncoming.map(req => (
              <div
                key={req.id}
                className="flex items-center gap-3 py-3"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
              >
                <Avatar name={req.friend.display_name || req.friend.username} accentColor={req.friend.accent_color} size={36} />
                <div className="flex-1 min-w-0">
                  <p style={{ color: '#f0f0f5', fontSize: '0.9375rem', fontWeight: 600 }}>
                    {req.friend.display_name || req.friend.username}
                  </p>
                  <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.8125rem' }}>@{req.friend.username}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => declineRequest(req.id)}
                    style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(240,240,245,0.6)', borderRadius: '0.5rem', fontSize: '0.8125rem', fontWeight: 600, padding: '0.3125rem 0.75rem' }}
                  >
                    Decline
                  </button>
                  <button
                    onClick={() => acceptRequest(req.id)}
                    style={{ background: 'oklch(72% 0.18 65)', color: '#000', borderRadius: '0.5rem', fontSize: '0.8125rem', fontWeight: 700, padding: '0.3125rem 0.75rem' }}
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Friends list */}
        {friendsLoading ? (
          <div className="flex justify-center py-6">
            <div className="w-5 h-5 rounded-full border-2 animate-spin"
              style={{ borderColor: 'oklch(72% 0.18 65)', borderTopColor: 'transparent' }} />
          </div>
        ) : friends.length === 0 && pendingIncoming.length === 0 ? (
          <div
            className="py-8 text-center rounded-2xl"
            style={{ background: '#16161f', border: '1px solid rgba(255,255,255,0.07)' }}
          >
            <p style={{ color: 'rgba(240,240,245,0.35)', fontSize: '0.9375rem' }}>No friends yet</p>
            <p style={{ color: 'rgba(240,240,245,0.22)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>Share your code or enter a friend's</p>
          </div>
        ) : (
          friends.map(f => (
            <button
              key={f.id}
              onClick={() => navigate(`/friend/${f.friend.id}`)}
              className="w-full flex items-center gap-3 py-3 text-left"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
            >
              <Avatar name={f.friend.display_name || f.friend.username} accentColor={f.friend.accent_color} size={36} />
              <div className="flex-1 min-w-0">
                <p style={{ color: '#f0f0f5', fontSize: '0.9375rem', fontWeight: 600 }}>
                  {f.friend.display_name || f.friend.username}
                </p>
                <p style={{ color: 'rgba(240,240,245,0.4)', fontSize: '0.8125rem' }}>@{f.friend.username}</p>
              </div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(240,240,245,0.25)" strokeWidth="2.5" strokeLinecap="round">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </button>
          ))
        )}
      </div>

      {/* Sign out */}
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
