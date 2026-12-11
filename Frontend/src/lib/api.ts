import { useQuery } from "@tanstack/react-query"

const rawBaseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:8000"
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "")

export type VideoStatus = "ready" | "processing" | "pending" | "failed" | (string & {})
export type SearchMode = "hybrid" | "visual" | "audio"
export type MatchType = "both" | "visual" | "audio"

export interface VideoSummary {
  id: string
  filename: string
  filepath: string
  duration: number | null
  status: VideoStatus
  error_message: string | null
  created_at: string | null
  preview_thumbnails: string[]
}

export interface CrossSearchResult {
  video_id: string
  filename: string
  timestamp_sec: number
  start_sec: number
  end_sec: number
  thumbnail_path: string | null
  text: string | null
  score: number
  match_type: MatchType
}

export interface CrossSearchResponse {
  query: string
  mode: SearchMode
  results: CrossSearchResult[]
}

export function resolveMediaUrl(path: string | null | undefined): string | null {
  if (!path) return null
  if (/^https?:\/\//i.test(path)) return path
  const normalized = path.replace(/\\/g, "/").replace(/^\/+/, "")
  return `${API_BASE_URL}/${normalized}`
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) {
    let detail = `Request failed (${response.status})`
    try {
      const body = (await response.json()) as { detail?: string }
      if (body.detail) detail = body.detail
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(detail)
  }
  return response.json() as Promise<T>
}

export function fetchVideos(): Promise<VideoSummary[]> {
  return fetchJson<VideoSummary[]>(`${API_BASE_URL}/videos`)
}

export interface SearchAllParams {
  q: string
  mode?: SearchMode
  top_k?: number
}

export function searchAll({
  q,
  mode = "hybrid",
  top_k = 12,
}: SearchAllParams): Promise<CrossSearchResponse> {
  const params = new URLSearchParams({
    q: q.trim(),
    mode,
    top_k: String(top_k),
  })
  return fetchJson<CrossSearchResponse>(`${API_BASE_URL}/search?${params.toString()}`)
}

export const queryKeys = {
  videos: ["videos"] as const,
  searchAll: (q: string, mode: SearchMode, topK: number) =>
    ["search", q.trim(), mode, topK] as const,
}

export function useVideos() {
  return useQuery({
    queryKey: queryKeys.videos,
    queryFn: fetchVideos,
    refetchInterval: (query) => {
      const hasActiveJob = query.state.data?.some(
        (v) => v.status === "pending" || v.status === "processing"
      )
      return hasActiveJob ? 4000 : false
    },
  })
}

export function useLibrarySearch({
  q,
  mode = "hybrid",
  top_k = 12,
}: SearchAllParams) {
  const trimmed = q.trim()
  return useQuery({
    queryKey: queryKeys.searchAll(trimmed, mode, top_k),
    queryFn: () => searchAll({ q: trimmed, mode, top_k }),
    enabled: trimmed.length > 0,
  })
}
