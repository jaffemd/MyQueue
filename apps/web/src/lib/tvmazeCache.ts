import { tvmaze } from './tvmaze'

export interface TVMazeEpisode {
  id: number
  season: number
  number: number
  name: string
  airdate: string  // YYYY-MM-DD or ''
  airtime: string
  runtime: number | null
}

const cache: Record<string, TVMazeEpisode[]> = {}
const inflight: Record<string, Promise<TVMazeEpisode[]>> = {}

export async function getEpisodes(tvmazeId: string): Promise<TVMazeEpisode[]> {
  if (cache[tvmazeId]) return cache[tvmazeId]
  if (!inflight[tvmazeId]) {
    inflight[tvmazeId] = tvmaze.episodes(tvmazeId).then((data: TVMazeEpisode[]) => {
      cache[tvmazeId] = data
      delete inflight[tvmazeId]
      return data
    })
  }
  return inflight[tvmazeId]
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function airedEpisodesInSeason(episodes: TVMazeEpisode[], season: number): TVMazeEpisode[] {
  const t = today()
  return episodes.filter(e => e.season === season && e.airdate && e.airdate <= t && e.number != null)
}

export function mostRecentAirDate(episodes: TVMazeEpisode[], season: number): string | null {
  const aired = airedEpisodesInSeason(episodes, season)
  if (aired.length === 0) return null
  return aired.reduce((latest, e) => e.airdate > latest ? e.airdate : latest, '')
}

export function nextUnreleasedAirDay(episodes: TVMazeEpisode[], season: number): string | null {
  const t = today()
  const upcoming = episodes
    .filter(e => e.season === season && e.airdate && e.airdate > t && e.number != null)
    .sort((a, b) => a.airdate.localeCompare(b.airdate))
  if (upcoming.length === 0) return null
  const date = new Date(upcoming[0].airdate + 'T12:00:00') // noon to avoid UTC offset issues
  return date.toLocaleDateString('en-US', { weekday: 'long' })
}

/** Returns the first aired episode in the given season NOT in the watchedIds set */
export function nextUnwatchedEpisode(
  episodes: TVMazeEpisode[],
  season: number,
  watchedIds: Set<string>
): TVMazeEpisode | null {
  const t = today()
  const candidates = episodes
    .filter(e => e.season === season && e.airdate && e.airdate <= t && e.number != null && !watchedIds.has(String(e.id)))
    .sort((a, b) => (a.number ?? 0) - (b.number ?? 0))
  return candidates[0] ?? null
}

export function allReleasedInSeason(episodes: TVMazeEpisode[], season: number): boolean {
  const t = today()
  return episodes.some(e => e.season === season && e.airdate && e.airdate > t && e.number != null) === false
    && episodes.some(e => e.season === season) === true
}
