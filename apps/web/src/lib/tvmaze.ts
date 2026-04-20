const BASE = 'https://api.tvmaze.com'

export const tvmaze = {
  schedule: (date: string) =>
    fetch(`${BASE}/schedule?date=${date}&country=US`).then(r => r.json()),
  episodes: (showId: string | number) =>
    fetch(`${BASE}/shows/${showId}/episodes`).then(r => r.json()),
  lookupByImdb: (imdbId: string) =>
    fetch(`${BASE}/lookup/shows?imdb=${imdbId}`).then(r => r.json()),
}
