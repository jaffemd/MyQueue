-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Generate a random 6-character alphanumeric friend code (collision-safe)
create or replace function public.generate_friend_code()
returns text as $$
declare
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  code text := '';
  i int;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(chars, floor(random() * 36 + 1)::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where friend_code = code);
  end loop;
  return code;
end;
$$ language plpgsql;

-- Profiles (mirrors auth.users, auto-created via trigger)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  display_name text,
  avatar_url text,
  friend_code text unique not null default public.generate_friend_code(),
  accent_color text default 'amber',
  created_at timestamptz default now()
);

-- Friendships (mutual/invite-based)
create table public.friendships (
  id uuid default uuid_generate_v4() primary key,
  requester_id uuid references public.profiles(id) on delete cascade,
  recipient_id uuid references public.profiles(id) on delete cascade,
  status text check (status in ('pending', 'accepted')) default 'pending',
  created_at timestamptz default now(),
  unique(requester_id, recipient_id)
);

-- Watchlist items
create table public.watchlist_items (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  content_id text not null,           -- TMDB content ID
  content_type text check (content_type in ('movie', 'tv')) not null,
  status text check (status in ('want_to_watch', 'watching', 'watched')) default 'want_to_watch',
  network text,                        -- streaming service / network (e.g. Netflix, HBO)
  episodes_seen int default 0,         -- TV only: episodes watched so far
  total_episodes int,                  -- TV only: total episode count
  air_day text,                        -- TV only: day of week new episodes air
  sort_order int,
  added_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, content_id, content_type)
);

-- Episode progress (TV only)
create table public.episode_progress (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  show_id text not null,              -- TMDB show ID
  episode_id text not null,           -- TVMaze episode ID
  season_number int not null,
  episode_number int not null,
  watched_at timestamptz default now(),
  unique(user_id, episode_id)
);

-- Ratings
create table public.ratings (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  content_id text not null,
  content_type text check (content_type in ('movie', 'tv')) not null,
  rating text check (rating in ('loved', 'liked', 'disliked')) not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, content_id, content_type)
);

-- Feed events
create table public.feed_events (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  event_type text check (event_type in (
    'added_to_watchlist', 'started_watching', 'marked_watched', 'finished_show'
  )) not null,
  content_id text not null,
  content_type text check (content_type in ('movie', 'tv')) not null,
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- Row Level Security
-- ============================================================

-- Profiles: public read, own write
alter table public.profiles enable row level security;
create policy "Profiles are viewable by everyone" on public.profiles for select using (true);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- Watchlist: own data + friends can read
alter table public.watchlist_items enable row level security;
create policy "Users can manage own watchlist" on public.watchlist_items
  for all using (auth.uid() = user_id);
create policy "Friends can view watchlists" on public.watchlist_items
  for select using (
    user_id in (
      select case when requester_id = auth.uid() then recipient_id else requester_id end
      from public.friendships
      where (requester_id = auth.uid() or recipient_id = auth.uid())
      and status = 'accepted'
    )
  );

-- Episode progress: own data only
alter table public.episode_progress enable row level security;
create policy "Users manage own episode progress" on public.episode_progress
  for all using (auth.uid() = user_id);

-- Ratings: own write, friends read
alter table public.ratings enable row level security;
create policy "Users manage own ratings" on public.ratings
  for all using (auth.uid() = user_id);
create policy "Friends can view ratings" on public.ratings
  for select using (
    user_id in (
      select case when requester_id = auth.uid() then recipient_id else requester_id end
      from public.friendships
      where (requester_id = auth.uid() or recipient_id = auth.uid())
      and status = 'accepted'
    )
  );

-- Friendships: users involved can read/write
alter table public.friendships enable row level security;
create policy "Users can view own friendships" on public.friendships
  for select using (auth.uid() = requester_id or auth.uid() = recipient_id);
create policy "Users can create friend requests" on public.friendships
  for insert with check (auth.uid() = requester_id);
create policy "Recipients can accept requests" on public.friendships
  for update using (auth.uid() = recipient_id);

-- Feed events: own write, friends read
alter table public.feed_events enable row level security;
create policy "Users manage own feed events" on public.feed_events
  for all using (auth.uid() = user_id);
create policy "Friends can view feed events" on public.feed_events
  for select using (
    user_id in (
      select case when requester_id = auth.uid() then recipient_id else requester_id end
      from public.friendships
      where (requester_id = auth.uid() or recipient_id = auth.uid())
      and status = 'accepted'
    )
  );
