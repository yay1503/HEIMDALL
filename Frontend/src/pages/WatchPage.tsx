import { AlertCircle, ArrowLeft, Film } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"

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
import { cleanVideoTitle, formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"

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
  const frames = framesQuery.data?.frames ?? []
  const segments = transcriptQuery.data?.segments ?? []
  const displayTitle = video ? cleanVideoTitle(video.filename) : videoId

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:h-[calc(100vh-80px)] lg:flex-none lg:grid-cols-[64fr_36fr]">
        <section
          aria-label="Video player"
          className="flex min-h-0 flex-col border-[#242429] lg:border-r"
        >
          <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[#242429] bg-[#0D0D0F] px-4">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                to="/"
                className="inline-flex shrink-0 items-center gap-1.5 font-sans text-xs font-medium text-[#71717A] transition-colors hover:text-[#F2F2F3]"
              >
                <ArrowLeft className="size-3.5" />
                <span>Library</span>
              </Link>

              <span aria-hidden="true" className="h-3.5 w-px bg-[#242429]" />

              {videoQuery.isLoading ? (
                <Skeleton className="h-4 w-48" />
              ) : (
                <div className="flex min-w-0 items-center gap-2">
                  {video && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 shrink-0",
                        video.status === "ready" && "bg-emerald-500",
                        (video.status === "processing" ||
                          video.status === "pending") &&
                          "animate-pulse bg-[#FF4D00]",
                        video.status === "failed" && "bg-red-500"
                      )}
                    />
                  )}
                  <h1
                    title={video?.filename ?? videoId}
                    className="truncate font-serif text-[22px] leading-none font-normal tracking-[-0.01em] text-[#F5F5F7]"
                  >
                    {displayTitle}
                  </h1>
                </div>
              )}
            </div>

            {video && (
              <div className="flex shrink-0 items-center gap-2.5 text-xs text-[#71717A]">
                {parsedT !== null && (
                  <span className="hidden font-mono tabular-nums text-[#FF4D00] sm:inline">
                    {formatDuration(parsedT)}
                  </span>
                )}
                <span className="font-mono tabular-nums text-[#A1A1AA]">
                  {formatDuration(effectiveDuration || video.duration)}
                </span>
                {frames.length > 0 && (
                  <>
                    <span className="text-[#52525B]">&middot;</span>
                    <span className="font-sans tabular-nums">
                      <span className="font-mono">{frames.length}</span> frames
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#050507] p-3 lg:p-4">
            <div className="flex h-full w-full items-center justify-center overflow-hidden border border-[#242429] bg-[#050507]">
              {videoQuery.isLoading && (
                <Skeleton className="h-full w-full rounded-none bg-[#131317]" />
              )}

              {!videoQuery.isLoading && videoQuery.isError && (
                <div className="flex flex-col items-center justify-center gap-2.5 p-6 text-center">
                  <AlertCircle className="size-5 text-red-500" />
                  <p className="text-xs font-medium text-[#F2F2F3]">
                    Could not load video
                  </p>
                  <p className="max-w-md text-xs text-[#71717A]">
                    {videoQuery.error instanceof Error
                      ? videoQuery.error.message
                      : "Video not found or backend unavailable."}
                  </p>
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
                <div className="flex flex-col items-center justify-center gap-2.5 p-6 text-center">
                  <AlertCircle className="size-5 text-red-500" />
                  <p className="text-xs font-medium text-[#F2F2F3]">
                    Video processing failed
                  </p>
                  <p className="max-w-md text-xs text-[#71717A]">
                    {video.error_message ??
                      "An unexpected error occurred during processing."}
                  </p>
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
                    onTimeUpdate={(e) =>
                      setCurrentTime(e.currentTarget.currentTime)
                    }
                    className="max-h-full w-full bg-[#050507] object-contain outline-none"
                  />
                )}

              {!videoQuery.isLoading &&
                !videoQuery.isError &&
                !isVideoFailed &&
                !videoUrl && (
                  <div className="flex flex-col items-center justify-center gap-2 text-[#71717A]">
                    <Film className="size-5 opacity-70" />
                    <p className="text-xs">Stream unavailable</p>
                  </div>
                )}
            </div>
          </div>

          <SemanticTimeline
            currentTime={currentTime}
            duration={effectiveDuration}
            frames={frames}
            results={searchResults}
            onSeek={(ts) => seekTo(ts, false)}
            onSelectResult={handleSelectResult}
          />
        </section>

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
          segments={segments}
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
      </div>

      <footer
        aria-label="Playback telemetry and keyboard shortcuts"
        className="flex h-7 shrink-0 items-center justify-between gap-4 border-t border-[#242429] bg-[#0D0D0F] px-4 font-sans text-[11px] text-[#71717A]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate">
            <span className="font-mono tabular-nums text-[#F2F2F3]">
              {formatDuration(currentTime)}
            </span>{" "}
            <span className="text-[#52525B]">/</span>{" "}
            <span className="font-mono tabular-nums">
              {formatDuration(effectiveDuration)}
            </span>
          </span>
          <span className="hidden sm:inline tabular-nums">
            <span className="font-mono">{frames.length}</span> frames
          </span>
          <span className="hidden sm:inline tabular-nums">
            <span className="font-mono">{segments.length}</span> segments
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span>
            <kbd className="font-mono text-[#F2F2F3]">/</kbd> search
          </span>
          <span>
            <kbd className="font-mono text-[#F2F2F3]">Space</kbd> play/pause
          </span>
          <span className="hidden sm:inline">
            <kbd className="font-mono text-[#F2F2F3]">J</kbd>/
            <kbd className="font-mono text-[#F2F2F3]">K</kbd> next/prev
          </span>
          <span className="hidden md:inline">
            <kbd className="font-mono text-[#F2F2F3]">⌘K</kbd> palette
          </span>
        </div>
      </footer>
    </div>
  )
}
