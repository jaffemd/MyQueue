import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth'

export interface FriendProfile {
  id: string
  username: string
  display_name: string | null
  accent_color: string
}

export interface Friendship {
  id: string
  requester_id: string
  recipient_id: string
  status: 'pending' | 'accepted'
  created_at: string
  friend: FriendProfile
}

export function useFriends() {
  const { user } = useAuth()
  const [friends, setFriends] = useState<Friendship[]>([])
  const [pendingIncoming, setPendingIncoming] = useState<Friendship[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAll = useCallback(async () => {
    if (!user) return
    setLoading(true)

    const { data: rows } = await supabase
      .from('friendships')
      .select('id, requester_id, recipient_id, status, created_at')
      .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`)

    if (!rows || rows.length === 0) {
      setFriends([])
      setPendingIncoming([])
      setLoading(false)
      return
    }

    const friendIds = rows.map(r => r.requester_id === user.id ? r.recipient_id : r.requester_id)
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, display_name, accent_color')
      .in('id', friendIds)

    const profileMap = Object.fromEntries((profiles ?? []).map(p => [p.id, p]))

    const mapped: Friendship[] = rows.map(r => ({
      ...r,
      status: r.status as 'pending' | 'accepted',
      friend: profileMap[r.requester_id === user.id ? r.recipient_id : r.requester_id] ?? null,
    })).filter(r => r.friend)

    setFriends(mapped.filter(r => r.status === 'accepted'))
    setPendingIncoming(mapped.filter(r => r.status === 'pending' && r.recipient_id === user.id))
    setLoading(false)
  }, [user])

  useEffect(() => { fetchAll() }, [fetchAll])

  const sendRequest = async (friendCode: string): Promise<{ error: string | null }> => {
    if (!user) return { error: 'Not logged in' }
    setError(null)

    const { data: target } = await supabase
      .from('profiles')
      .select('id')
      .eq('friend_code', friendCode.toUpperCase().trim())
      .maybeSingle()

    if (!target) return { error: 'Friend code not found' }
    if (target.id === user.id) return { error: "That's your own friend code" }

    const { error: insertError } = await supabase
      .from('friendships')
      .insert({ requester_id: user.id, recipient_id: target.id, status: 'pending' })

    if (insertError) {
      if (insertError.code === '23505') return { error: 'Already friends or request pending' }
      return { error: 'Failed to send request' }
    }

    await fetchAll()
    return { error: null }
  }

  const acceptRequest = async (friendshipId: string) => {
    await supabase
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', friendshipId)
    await fetchAll()
  }

  const declineRequest = async (friendshipId: string) => {
    await supabase
      .from('friendships')
      .delete()
      .eq('id', friendshipId)
    await fetchAll()
  }

  const removeFriend = async (friendshipId: string) => {
    await supabase
      .from('friendships')
      .delete()
      .eq('id', friendshipId)
    await fetchAll()
  }

  return { friends, pendingIncoming, loading, error, setError, sendRequest, acceptRequest, declineRequest, removeFriend }
}
