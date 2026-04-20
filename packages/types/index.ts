export type ContentType = 'movie' | 'tv'
export type WatchStatus = 'want_to_watch' | 'watching' | 'watched'
export type Rating = 'loved' | 'liked' | 'disliked'
export type FriendshipStatus = 'pending' | 'accepted'
export type AccentColor = 'amber' | 'indigo' | 'teal'
export type FeedEventType = 'added_to_watchlist' | 'started_watching' | 'marked_watched' | 'finished_show'

export interface Profile {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  friend_code: string
  accent_color: AccentColor
  created_at: string
}

export interface WatchlistItem {
  id: string
  user_id: string
  content_id: string
  content_type: ContentType
  status: WatchStatus
  network: string | null
  episodes_seen: number
  total_episodes: number | null
  air_day: string | null
  tvmaze_id: string | null
  sort_order: number | null
  added_at: string
  updated_at: string
}

export interface EpisodeProgress {
  id: string
  user_id: string
  show_id: string
  episode_id: string
  season_number: number
  episode_number: number
  watched_at: string
}

export interface RatingRow {
  id: string
  user_id: string
  content_id: string
  content_type: ContentType
  rating: Rating
  created_at: string
  updated_at: string
}

export interface FeedEvent {
  id: string
  user_id: string
  event_type: FeedEventType
  content_id: string
  content_type: ContentType
  metadata: Record<string, unknown>
  created_at: string
}

export interface Friendship {
  id: string
  requester_id: string
  recipient_id: string
  status: FriendshipStatus
  created_at: string
}
