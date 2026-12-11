import { AlertCircle, ArrowLeft, Clock, Film } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SemanticTimeline } from "@/components/watch/SemanticTimeline"
import { WatchSearchPanel } from "@/components/watch/WatchSearchPanel"
import {
  resolveMediaUrl,
  useVideo,
  useVideoFrames,
  useVideoSearch,
  useVideoTranscript,
  type SearchMode,
  type VideoSearchResult,
} from "@/lib/api"
import { formatDuration } from "@/lib/format"

function parseSearchMode(raw: string | null): SearchMode {
  if (raw === "visual" || raw === "audio" || raw === "hybrid") {
    return raw
  }
  return "hybrid"
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true
  }
  return target.isContentEditable
}

export function WatchPage() {
  const { videoId = "" } = useParams<{ videoId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawT = searchParams.get("t")
  const parsedT =
    rawT !== null && rawT.trim() !== "" && Number.isFinite(Number(rawT))
      ? Math.max(0, Number(rawT))
      : null

  const submittedQuery = (searchParams.get("q") ?? "").trim()
  const mode = parseSearchMode(searchParams.get("mode"))

  const [inputValue, setInputValue] = useState(submittedQuery)
  const [prevSubmittedQuery, setPrevSubmittedQuery] = useState(submittedQuery)
  if (prevSubmittedQuery !== submittedQuery) {
    setPrevSubmittedQuery(submittedQuery)
    setInputValue(submittedQuery)
  }

  const [currentTime, setCurrentTime] = useState(0)
  const [playerDuration, setPlayerDuration] = useState<number | null>(null)
  const [activeTimestamp, setActiveTimestamp] = useState<number | null>(parsedT)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const appliedSeekKeyRef = useRef<string | null>(null)
  const seekKey = `${videoId}:${rawT ?? ""}`

  const videoQuery = useVideo(videoId)
  const video = videoQuery.data

  const canSearch = !video || video.status === "ready"
  const searchQuery = useVideoSearch({
    videoId,
    q: submittedQuery,
    mode,
    top_k: 10,
    enabled: canSearch,
  })
  const framesQuery = useVideoFrames(videoId, canSearch)
  const transcriptQuery = useVideoTranscript(videoId, canSearch)

  const searchResults = useMemo(
    () => (submittedQuery ? (searchQuery.data?.results ?? []) : []),
    [submittedQuery, searchQuery.data?.results]
  )

  const handleLoadedMetadata = () => {
    const el = videoRef.current
    if (!el) return
    if (Number.isFinite(el.duration) && el.duration > 0) {
      setPlayerDuration(el.duration)
    }
    if (
      parsedT === null ||
      appliedSeekKeyRef.current === seekKey ||
      el.readyState < 1
    ) {
      return
    }
    const clamped =
      Number.isFinite(el.duration) && el.duration > 0
        ? Math.min(parsedT, el.duration)
        : parsedT
    el.currentTime = clamped
    setCurrentTime(clamped)
    setActiveTimestamp(clamped)
    appliedSeekKeyRef.current = seekKey
  }

  useEffect(() => {
    const el = videoRef.current
    if (
      !el ||
      parsedT === null ||
      appliedSeekKeyRef.current === seekKey ||
      el.readyState < 1
    ) {
      return
    }
    const clamped =
      Number.isFinite(el.duration) && el.duration > 0
        ? Math.min(parsedT, el.duration)
        : parsedT
    el.currentTime = clamped
    appliedSeekKeyRef.current = seekKey
  }, [parsedT, seekKey, video?.filepath])

  const seekTo = useCallback((timestampSec: number, autoPlay = false) => {
    const el = videoRef.current
    setActiveTimestamp(timestampSec)
    if (!el) return
    el.currentTime = timestampSec
    setCurrentTime(timestampSec)
    if (autoPlay) {
      void el.play().catch(() => {
        // Ignore browser autoplay restrictions if triggered programmatically
      })
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (isEditableTarget(event.target)) return
      if (document.querySelector('[role="dialog"]')) return

      const key = event.key.toLowerCase()

      if (event.key === "/") {
        const searchInput = document.getElementById(
          "watch-search-input"
        ) as HTMLInputElement | null
        if (searchInput && !searchInput.disabled) {
          event.preventDefault()
          searchInput.focus()
          searchInput.select()
        }
        return
      }

      if (event.code === "Space" || event.key === " ") {
        const el = videoRef.current
        if (!el) return
        event.preventDefault()
        if (el.paused) {
          void el.play().catch(() => {})
        } else {
          el.pause()
        }
        return
      }

      if ((key === "j" || key === "k") && searchResults.length > 0) {
        event.preventDefault()
        const currentIdx = searchResults.findIndex(
          (r) =>
            activeTimestamp !== null &&
            Math.abs(r.timestamp_sec - activeTimestamp) < 0.25
        )
        const nextIdx =
          key === "j"
            ? currentIdx < 0
              ? 0
              : Math.min(currentIdx + 1, searchResults.length - 1)
            : currentIdx < 0
              ? 0
              : Math.max(currentIdx - 1, 0)

        const targetResult = searchResults[nextIdx]
        if (targetResult) {
          seekTo(targetResult.timestamp_sec, true)
          const cardEl = document.querySelector(
            `[data-result-index="${nextIdx}"]`
          )
          cardEl?.scrollIntoView({ behavior: "smooth", block: "nearest" })
        }
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activeTimestamp, searchResults, seekTo])

  const handleSubmit = (query: string) => {
    const next = new URLSearchParams(searchParams)
    next.set("q", query)
    next.set("mode", mode)
    setSearchParams(next)
  }

  const handleModeChange = (nextMode: SearchMode) => {
    const next = new URLSearchParams(searchParams)
    next.set("mode", nextMode)
    if (submittedQuery) {
      next.set("q", submittedQuery)
    }
    setSearchParams(next, { replace: true })
  }

  const handleClear = () => {
    setInputValue("")
    const next = new URLSearchParams(searchParams)
    next.delete("q")
    setSearchParams(next, { replace: true })
  }

  const handleSelectResult = (result: VideoSearchResult) => {
    seekTo(result.timestamp_sec, true)
  }

  const handleSeekSegment = (startSec: number) => {
    seekTo(startSec, true)
  }

  const videoUrl = resolveMediaUrl(video?.filepath)
  const effectiveDuration =
    playerDuration && playerDuration > 0
      ? playerDuration
      : (video?.duration ?? 0)
  const isVideoFailed = video?.status === "failed"

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            render={<Link to="/" />}
            nativeButton={false}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft data-icon="inline-start" />
            <span>Library</span>
          </Button>

          <span aria-hidden="true" className="h-4 w-px bg-border" />

          {videoQuery.isLoading ? (
            <Skeleton className="h-5 w-52" />
          ) : (
            <h1
              title={video?.filename ?? videoId}
              className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg"
            >
              {video?.filename ?? videoId}
            </h1>
          )}
        </div>

        {video && (
          <div className="flex items-center gap-2">
            <Badge
              variant={isVideoFailed ? "destructive" : "outline"}
              className="font-mono text-[11px] uppercase"
            >
              {video.status}
            </Badge>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white/[0.03] px-2.5 py-1 font-mono text-xs tabular-nums text-muted-foreground">
              <Clock className="size-3.5" />
              <span>{formatDuration(effectiveDuration || video.duration)}</span>
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[62fr_38fr] lg:items-start">
        <section aria-label="Video player" className="flex min-w-0 flex-col gap-3">
          <div className="glass-card overflow-hidden rounded-xl">
            {videoQuery.isLoading && (
              <Skeleton className="aspect-video w-full rounded-none" />
            )}

            {!videoQuery.isLoading && videoQuery.isError && (
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 p-6 text-center">
                <AlertCircle className="size-6 text-destructive" />
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-medium text-foreground">
                    Could not load video
                  </p>
                  <p className="max-w-md text-xs text-muted-foreground">
                    {videoQuery.error instanceof Error
                      ? videoQuery.error.message
                      : "Video not found or backend unavailable."}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void videoQuery.refetch()}
                >
                  Retry
                </Button>
              </div>
            )}

            {!videoQuery.isLoading && !videoQuery.isError && isVideoFailed && (
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 p-6 text-center">
                <AlertCircle className="size-6 text-destructive" />
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-medium text-foreground">
                    Video processing failed
                  </p>
                  <p className="max-w-md text-xs text-muted-foreground">
                    {video.error_message ??
                      "An unexpected error occurred during video ingestion."}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  render={<Link to="/" />}
                  nativeButton={false}
                >
                  Return to Library
                </Button>
              </div>
            )}

            {!videoQuery.isLoading &&
              !videoQuery.isError &&
              !isVideoFailed &&
              videoUrl && (
                <video
                  ref={videoRef}
                  key={videoUrl}
                  src={videoUrl}
                  controls
                  preload="metadata"
                  onLoadedMetadata={handleLoadedMetadata}
                  onDurationChange={(e) => {
                    const dur = e.currentTarget.duration
                    if (Number.isFinite(dur) && dur > 0) {
                      setPlayerDuration(dur)
                    }
                  }}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  className="aspect-video w-full bg-black object-contain outline-none"
                />
              )}

            {!videoQuery.isLoading &&
              !videoQuery.isError &&
              !isVideoFailed &&
              !videoUrl && (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                  <Film className="size-6 opacity-70" />
                  <p className="text-xs">Video stream unavailable</p>
                </div>
              )}
          </div>

          <SemanticTimeline
            currentTime={currentTime}
            duration={effectiveDuration}
            frames={framesQuery.data?.frames ?? []}
            results={searchResults}
            onSeek={(ts) => seekTo(ts, false)}
            onSelectResult={handleSelectResult}
          />

          {video && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2">
                {parsedT !== null && (
                  <Badge
                    variant="outline"
                    className="font-mono text-[10px] tabular-nums text-muted-foreground"
                  >
                    Seeked from ?t={formatDuration(parsedT)}
                  </Badge>
                )}
              </div>

              <span className="truncate font-mono text-[11px] text-muted-foreground">
                id: {video.id}
              </span>
            </div>
          )}
        </section>

        <div className="flex min-w-0 flex-col gap-2">
          <WatchSearchPanel
            inputValue={inputValue}
            onInputChange={setInputValue}
            submittedQuery={submittedQuery}
            mode={mode}
            onModeChange={handleModeChange}
            onSubmit={handleSubmit}
            onClear={handleClear}
            results={searchResults}
            isLoading={searchQuery.isLoading}
            isFetching={searchQuery.isFetching}
            isError={searchQuery.isError}
            errorMessage={
              searchQuery.error instanceof Error
                ? searchQuery.error.message
                : undefined
            }
            onRetry={() => void searchQuery.refetch()}
            onSelectResult={handleSelectResult}
            activeTimestamp={activeTimestamp}
            videoStatus={video?.status}
            segments={transcriptQuery.data?.segments ?? []}
            isTranscriptLoading={transcriptQuery.isLoading}
            isTranscriptError={transcriptQuery.isError}
            transcriptErrorMessage={
              transcriptQuery.error instanceof Error
                ? transcriptQuery.error.message
                : undefined
            }
            onRetryTranscript={() => void transcriptQuery.refetch()}
            currentTime={currentTime}
            onSeekSegment={handleSeekSegment}
          />

          <div
            aria-label="Keyboard shortcuts"
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1.5 font-mono text-[10px] text-muted-foreground"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <kbd className="rounded border border-border bg-white/[0.04] px-1 py-0.5 text-foreground/80">
                  /
                </kbd>
                <span>search</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="rounded border border-border bg-white/[0.04] px-1 py-0.5 text-foreground/80">
                  Space
                </kbd>
                <span>play/pause</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="rounded border border-border bg-white/[0.04] px-1 py-0.5 text-foreground/80">
                  J
                </kbd>
                <span>/</span>
                <kbd className="rounded border border-border bg-white/[0.04] px-1 py-0.5 text-foreground/80">
                  K
                </kbd>
                <span>next/prev hit</span>
              </span>
            </div>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-border bg-white/[0.04] px-1 py-0.5 text-foreground/80">
                ⌘K
              </kbd>
              <span>palette</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
