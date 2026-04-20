const BASE = 'https://api.themoviedb.org/3'
const TOKEN = import.meta.env.VITE_TMDB_BEARER_TOKEN

const headers = {
  Authorization: `Bearer ${TOKEN}`,
  'Content-Type': 'application/json',
}

export const tmdb = {
  search: (query: string) =>
    fetch(`${BASE}/search/multi?query=${encodeURIComponent(query)}&include_adult=false`, { headers }).then(r => r.json()),
  movie: (id: number) =>
    fetch(`${BASE}/movie/${id}?append_to_response=credits,watch/providers`, { headers }).then(r => r.json()),
  tv: (id: number) =>
    fetch(`${BASE}/tv/${id}?append_to_response=credits,watch/providers,external_ids`, { headers }).then(r => r.json()),
  config: () =>
    fetch(`${BASE}/configuration`, { headers }).then(r => r.json()),
}

export const POSTER_BASE = 'https://image.tmdb.org/t/p/w342'
export const POSTER_THUMB = 'https://image.tmdb.org/t/p/w92'
