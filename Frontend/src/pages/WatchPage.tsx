import { AlertCircle, ArrowLeft, Clock, Film } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { WatchSearchPanel } from "@/components/watch/WatchSearchPanel"
import {
  resolveMediaUrl,
  useVideo,
  useVideoSearch,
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

  const applyInitialSeek = () => {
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
    setActiveTimestamp(result.timestamp_sec)
    const el = videoRef.current
    if (!el) return
    el.currentTime = result.timestamp_sec
    setCurrentTime(result.timestamp_sec)
    void el.play().catch(() => {
      // Ignore browser autoplay restrictions if triggered programmatically
    })
  }

  const videoUrl = resolveMediaUrl(video?.filepath)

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
              variant={video.status === "failed" ? "destructive" : "outline"}
              className="font-mono text-[11px] uppercase"
            >
              {video.status}
            </Badge>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white/[0.03] px-2.5 py-1 font-mono text-xs text-muted-foreground">
              <Clock className="size-3.5" />
              <span>{formatDuration(video.duration)}</span>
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

            {!videoQuery.isLoading && !videoQuery.isError && videoUrl && (
              <video
                ref={videoRef}
                key={videoUrl}
                src={videoUrl}
                controls
                preload="metadata"
                onLoadedMetadata={applyInitialSeek}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                className="aspect-video w-full bg-black object-contain outline-none"
              />
            )}

            {!videoQuery.isLoading && !videoQuery.isError && !videoUrl && (
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                <Film className="size-6 opacity-70" />
                <p className="text-xs">Video stream unavailable</p>
              </div>
            )}
          </div>

          {video && (
            <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
              <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
                <span className="text-foreground">
                  {formatDuration(currentTime)}
                </span>
                <span>/</span>
                <span>{formatDuration(video.duration)}</span>
                {parsedT !== null && (
                  <Badge
                    variant="outline"
                    className="font-mono text-[10px] text-muted-foreground"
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

        <WatchSearchPanel
          inputValue={inputValue}
          onInputChange={setInputValue}
          submittedQuery={submittedQuery}
          mode={mode}
          onModeChange={handleModeChange}
          onSubmit={handleSubmit}
          onClear={handleClear}
          results={searchQuery.data?.results ?? []}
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
        />
      </div>
    </div>
  )
}
