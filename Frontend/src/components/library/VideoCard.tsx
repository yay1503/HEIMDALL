import { AlertCircle, Film, Trash2 } from "lucide-react"
import { useEffect, useState, type MouseEvent } from "react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { useUpload } from "@/components/upload/upload-context"
import { resolveMediaUrl, type VideoStatus, type VideoSummary } from "@/lib/api"
import { formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"

interface VideoCardProps {
  video: VideoSummary
  onRequestDelete?: (video: VideoSummary) => void
}

function StatusBadge({ status }: { status: VideoStatus }) {
  if (status === "failed") {
    return (
      <Badge
        variant="destructive"
        className="font-mono text-[10px] tracking-wide uppercase"
      >
        failed
      </Badge>
    )
  }

  if (status === "ready") {
    return (
      <Badge
        variant="secondary"
        className="border border-white/10 bg-[#0A0B0F]/80 font-mono text-[10px] tracking-wide text-foreground uppercase backdrop-blur-md"
      >
        ready
      </Badge>
    )
  }

  return (
    <Badge
      variant="outline"
      className="bg-[#0A0B0F]/80 font-mono text-[10px] tracking-wide text-muted-foreground uppercase backdrop-blur-md"
    >
      {status}
    </Badge>
  )
}

export function VideoCard({ video, onRequestDelete }: VideoCardProps) {
  const { openVideoStatus } = useUpload()
  const thumbnails = (video.preview_thumbnails ?? [])
    .map((p) => resolveMediaUrl(p))
    .filter((url): url is string => Boolean(url))

  const [isHovered, setIsHovered] = useState(false)
  const [frameIndex, setFrameIndex] = useState(0)

  useEffect(() => {
    if (!isHovered || thumbnails.length <= 1) {
      return
    }
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % thumbnails.length)
    }, 600)

    return () => window.clearInterval(timer)
  }, [isHovered, thumbnails.length])

  const handleMouseEnter = () => {
    setIsHovered(true)
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    setFrameIndex(0)
  }

  const handleDeleteClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    onRequestDelete?.(video)
  }

  const isReady = video.status === "ready"
  const isInProgress =
    video.status === "pending" || video.status === "processing"
  const activeSrc = thumbnails[frameIndex] ?? thumbnails[0] ?? null

  const cardContent = (
    <article
      className={cn(
        "glass-card flex h-full flex-col overflow-hidden rounded-xl transition-colors",
        isReady || isInProgress
          ? "group-hover:border-white/15 group-hover:bg-white/[0.045]"
          : "opacity-85 group-hover:border-white/12"
      )}
    >
      <div className="relative aspect-video w-full overflow-hidden border-b border-border bg-black/40">
        {activeSrc ? (
          <img
            src={activeSrc}
            alt={video.filename}
            loading="lazy"
            className="size-full object-cover transition-opacity duration-200"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
            {video.status === "failed" ? (
              <AlertCircle className="size-5 text-destructive" />
            ) : (
              <Film className="size-5 opacity-70" />
            )}
            <span className="font-mono text-[11px] uppercase tracking-wider">
              {video.status === "failed" ? "Ingestion failed" : "No preview yet"}
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-2.5">
          <StatusBadge status={video.status} />
          <span className="rounded-md border border-white/10 bg-[#0A0B0F]/80 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-foreground backdrop-blur-md">
            {formatDuration(video.duration)}
          </span>
        </div>

        {isHovered && thumbnails.length > 1 && (
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2 flex gap-1">
            {thumbnails.map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  "h-0.5 flex-1 rounded-full transition-colors",
                  idx === frameIndex ? "bg-foreground/90" : "bg-white/25"
                )}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-1.5 p-3.5 pr-11">
        <h3
          title={video.filename}
          className="truncate text-sm font-medium text-foreground"
        >
          {video.filename}
        </h3>

        {video.status === "failed" && video.error_message ? (
          <p className="line-clamp-1 text-xs text-destructive">
            {video.error_message}
          </p>
        ) : (
          <p className="font-mono text-[11px] text-muted-foreground">
            {isReady
              ? "Indexed · Click to watch"
              : isInProgress
                ? "Indexing · Click for live progress"
                : `Status: ${video.status}`}
          </p>
        )}
      </div>
    </article>
  )

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group relative h-full"
    >
      {isReady ? (
        <Link
          to={`/watch/${encodeURIComponent(video.id)}`}
          className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bifrost-violet/70"
        >
          {cardContent}
        </Link>
      ) : isInProgress ? (
        <button
          type="button"
          onClick={() => openVideoStatus(video.id, video.filename)}
          className="block h-full w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bifrost-cyan/70"
        >
          {cardContent}
        </button>
      ) : (
        <div aria-disabled="true" className="h-full cursor-default">
          {cardContent}
        </div>
      )}

      {onRequestDelete && (
        <button
          type="button"
          onClick={handleDeleteClick}
          aria-label={`Delete ${video.filename}`}
          title="Delete video"
          className={cn(
            "absolute right-3 bottom-3 z-10 inline-flex size-7 items-center justify-center rounded-lg border border-transparent text-muted-foreground opacity-0 transition-all",
            "group-hover:opacity-100 focus-visible:opacity-100",
            "hover:border-destructive/30 hover:bg-destructive/12 hover:text-destructive",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/60"
          )}
        >
          <Trash2 className="size-3.5" />
        </button>
      )}
    </div>
  )
}
