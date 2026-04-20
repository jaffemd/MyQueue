alter table public.watchlist_items
  add column current_season int,
  add column current_episode int,
  add column season_episode_count int,
  add column total_seasons int;
