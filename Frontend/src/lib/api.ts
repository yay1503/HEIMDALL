import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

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
  frame_count?: number
}

export interface VideoDetail {
  id: string
  filename: string
  filepath: string
  duration: number | null
  status: VideoStatus
  error_message: string | null
  created_at: string | null
  frame_count?: number
}

export interface VideoSearchResult {
  timestamp_sec: number
  start_sec: number
  end_sec: number
  thumbnail_path: string | null
  text: string | null
  score: number
  match_type: MatchType
}

export interface VideoSearchResponse {
  video_id: string
  query: string
  mode: SearchMode
  results: VideoSearchResult[]
}

export interface VideoFrame {
  timestamp_sec: number
  thumbnail_path: string
}

export interface VideoFramesResponse {
  video_id: string
  frames: VideoFrame[]
}

export interface TranscriptSegment {
  start_sec: number
  end_sec: number
  text: string
}

export interface VideoTranscriptResponse {
  video_id: string
  segments: TranscriptSegment[]
}

export interface UploadVideoResponse {
  video_id: string
  status: VideoStatus
  filepath: string
}

export interface VideoStatusResponse {
  video_id: string
  status: VideoStatus
  progress: string
  error_message: string | null
}

export interface DeleteVideoResponse {
  deleted: boolean
  video_id: string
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

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch {
    throw new Error(
      `Cannot reach Heimdall API at ${API_BASE_URL}. Verify the backend server is running.`
    )
  }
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

export function fetchVideo(videoId: string): Promise<VideoDetail> {
  return fetchJson<VideoDetail>(
    `${API_BASE_URL}/videos/${encodeURIComponent(videoId)}`
  )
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

export interface SearchVideoParams {
  videoId: string
  q: string
  mode?: SearchMode
  top_k?: number
}

export function searchVideo({
  videoId,
  q,
  mode = "hybrid",
  top_k = 10,
}: SearchVideoParams): Promise<VideoSearchResponse> {
  const params = new URLSearchParams({
    q: q.trim(),
    mode,
    top_k: String(top_k),
  })
  return fetchJson<VideoSearchResponse>(
    `${API_BASE_URL}/videos/${encodeURIComponent(videoId)}/search?${params.toString()}`
  )
}

export function fetchVideoFrames(videoId: string): Promise<VideoFramesResponse> {
  return fetchJson<VideoFramesResponse>(
    `${API_BASE_URL}/videos/${encodeURIComponent(videoId)}/frames`
  )
}

export function fetchVideoTranscript(
  videoId: string
): Promise<VideoTranscriptResponse> {
  return fetchJson<VideoTranscriptResponse>(
    `${API_BASE_URL}/videos/${encodeURIComponent(videoId)}/transcript`
  )
}

export function fetchVideoStatus(videoId: string): Promise<VideoStatusResponse> {
  return fetchJson<VideoStatusResponse>(
    `${API_BASE_URL}/videos/${encodeURIComponent(videoId)}/status`
  )
}

export async function uploadVideo(file: File): Promise<UploadVideoResponse> {
  const formData = new FormData()
  formData.append("file", file)

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/videos/upload`, {
      method: "POST",
      body: formData,
    })
  } catch {
    throw new Error(
      `Cannot reach Heimdall API at ${API_BASE_URL}. Verify the backend server is running.`
    )
  }
  if (!response.ok) {
    let detail = `Upload failed (${response.status})`
    try {
      const body = (await response.json()) as { detail?: string }
      if (body.detail) detail = body.detail
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(detail)
  }
  return response.json() as Promise<UploadVideoResponse>
}

export function deleteVideo(videoId: string): Promise<DeleteVideoResponse> {
  return fetchJson<DeleteVideoResponse>(
    `${API_BASE_URL}/videos/${encodeURIComponent(videoId)}`,
    { method: "DELETE" }
  )
}

export const queryKeys = {
  videos: ["videos"] as const,
  video: (videoId: string) => ["video", videoId] as const,
  videoStatus: (videoId: string) => ["videoStatus", videoId] as const,
  videoFrames: (videoId: string) => ["videoFrames", videoId] as const,
  videoTranscript: (videoId: string) => ["videoTranscript", videoId] as const,
  searchAll: (q: string, mode: SearchMode, topK: number) =>
    ["search", q.trim(), mode, topK] as const,
  searchVideo: (videoId: string, q: string, mode: SearchMode, topK: number) =>
    ["videoSearch", videoId, q.trim(), mode, topK] as const,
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

export function useVideo(videoId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.video(videoId ?? ""),
    queryFn: () => fetchVideo(videoId!),
    enabled: Boolean(videoId),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === "pending" || status === "processing" ? 4000 : false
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

export function useVideoSearch({
  videoId,
  q,
  mode = "hybrid",
  top_k = 10,
  enabled = true,
}: SearchVideoParams & { enabled?: boolean }) {
  const trimmed = q.trim()
  return useQuery({
    queryKey: queryKeys.searchVideo(videoId, trimmed, mode, top_k),
    queryFn: () => searchVideo({ videoId, q: trimmed, mode, top_k }),
    enabled: Boolean(videoId) && trimmed.length > 0 && enabled,
  })
}

export function useVideoFrames(
  videoId: string | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.videoFrames(videoId ?? ""),
    queryFn: () => fetchVideoFrames(videoId!),
    enabled: Boolean(videoId) && enabled,
  })
}

export function useVideoTranscript(
  videoId: string | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.videoTranscript(videoId ?? ""),
    queryFn: () => fetchVideoTranscript(videoId!),
    enabled: Boolean(videoId) && enabled,
  })
}

export function useVideoStatus(
  videoId: string | null | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.videoStatus(videoId ?? ""),
    queryFn: () => fetchVideoStatus(videoId!),
    enabled: Boolean(videoId) && enabled,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === "ready" || status === "failed") {
        return false
      }
      return 2000
    },
  })
}

export function useUploadVideo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: uploadVideo,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.videos })
    },
  })
}

export function useDeleteVideo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteVideo,
    onSuccess: (_data, videoId) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.videos })
      void queryClient.invalidateQueries({ queryKey: ["search"] })
      queryClient.removeQueries({ queryKey: queryKeys.video(videoId) })
      queryClient.removeQueries({ queryKey: queryKeys.videoStatus(videoId) })
      queryClient.removeQueries({ queryKey: queryKeys.videoFrames(videoId) })
      queryClient.removeQueries({ queryKey: queryKeys.videoTranscript(videoId) })
    },
  })
}
