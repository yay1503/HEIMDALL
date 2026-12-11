import { AlertCircle, Film, Trash2 } from "lucide-react"
import { useRef, useState, type MouseEvent } from "react"
import { Link } from "react-router-dom"

import { useUpload } from "@/components/upload/upload-context"
import { resolveMediaUrl, type VideoStatus, type VideoSummary } from "@/lib/api"
import { formatDuration, stripVideoExtension } from "@/lib/format"
import { cn } from "@/lib/utils"

interface VideoCardProps {
  video: VideoSummary
  onRequestDelete?: (video: VideoSummary) => void
}

function StatusLed({ status }: { status: VideoStatus }) {
  return (
    <span
      aria-label={`Status: ${status}`}
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        status === "ready" && "bg-emerald-500",
        (status === "processing" || status === "pending") &&
          "animate-pulse bg-[#F59E0B]",
        status === "failed" && "bg-red-500",
        status !== "ready" &&
          status !== "processing" &&
          status !== "pending" &&
          status !== "failed" &&
          "bg-[#6B7280]"
      )}
    />
  )
}

export function VideoCard({ video, onRequestDelete }: VideoCardProps) {
  const { openVideoStatus } = useUpload()
  const thumbRef = useRef<HTMLDivElement | null>(null)

  const thumbnails = (video.preview_thumbnails ?? [])
    .map((p) => resolveMediaUrl(p))
    .filter((url): url is string => Boolean(url))

  const [scrubRatio, setScrubRatio] = useState<number | null>(null)
  const [frameIndex, setFrameIndex] = useState(0)

  const handleThumbMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const el = thumbRef.current
    if (!el || thumbnails.length === 0) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = Math.min(
      Math.max((event.clientX - rect.left) / rect.width, 0),
      0.9999
    )
    setScrubRatio(ratio)
    setFrameIndex(Math.floor(ratio * thumbnails.length))
  }

  const handleThumbMouseLeave = () => {
    setScrubRatio(null)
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
  const displayTitle = stripVideoExtension(video.filename)

  const telemetryText =
    video.status === "failed" && video.error_message
      ? video.error_message
      : typeof video.frame_count === "number"
        ? `${formatDuration(video.duration)} · ${video.frame_count} FRM`
        : formatDuration(video.duration)

  const cardBody = (
    <article
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-sm border border-[#1C1F26] bg-[#111318] transition-colors",
        isReady || isInProgress
          ? "group-hover:border-[#2C313C] group-hover:bg-[#14171F]"
          : "opacity-85"
      )}
    >
      <div
        ref={thumbRef}
        onMouseMove={handleThumbMouseMove}
        onMouseLeave={handleThumbMouseLeave}
        className="relative aspect-video w-full overflow-hidden border-b border-[#1C1F26] bg-[#050507]"
      >
        {activeSrc ? (
          <img
            src={activeSrc}
            alt={displayTitle}
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1.5 text-[#6B7280]">
            {video.status === "failed" ? (
              <AlertCircle className="size-4 text-red-500" />
            ) : (
              <Film className="size-4 opacity-70" />
            )}
            <span className="font-mono text-[10px] tracking-wider uppercase">
              {video.status === "failed" ? "FAILED" : video.status}
            </span>
          </div>
        )}

        {scrubRatio !== null && thumbnails.length > 0 && (
          <span
            aria-hidden="true"
            style={{ left: `${scrubRatio * 100}%` }}
            className="pointer-events-none absolute inset-y-0 z-10 w-px bg-[#F59E0B]"
          />
        )}
      </div>

      <div className="flex flex-col gap-1 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <StatusLed status={video.status} />
          <h3
            title={video.filename}
            className="truncate text-xs font-medium text-[#E5E7EB]"
          >
            {displayTitle}
          </h3>
        </div>

        <p
          title={telemetryText}
          className={cn(
            "truncate pl-3.5 font-mono text-[11px] tabular-nums",
            video.status === "failed" ? "text-red-400" : "text-[#6B7280]"
          )}
        >
          {telemetryText}
        </p>
      </div>
    </article>
  )

  return (
    <div className="group relative h-full">
      {isReady ? (
        <Link
          to={`/watch/${encodeURIComponent(video.id)}`}
          className="block h-full rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F59E0B]"
        >
          {cardBody}
        </Link>
      ) : isInProgress ? (
        <button
          type="button"
          onClick={() => openVideoStatus(video.id, video.filename)}
          className="block h-full w-full rounded-sm text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F59E0B]"
        >
          {cardBody}
        </button>
      ) : (
        <div aria-disabled="true" className="h-full cursor-default">
          {cardBody}
        </div>
      )}

      {onRequestDelete && (
        <button
          type="button"
          onClick={handleDeleteClick}
          aria-label={`Delete ${video.filename}`}
          title="Delete asset"
          className={cn(
            "absolute top-2 right-2 z-20 inline-flex size-6 items-center justify-center rounded-sm border border-[#1C1F26] bg-[#0A0B0E]/90 text-[#6B7280] opacity-0 transition-opacity",
            "group-hover:opacity-100 focus-visible:opacity-100",
            "hover:border-red-500/50 hover:text-red-400",
            "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500"
          )}
        >
          <Trash2 className="size-3" />
        </button>
      )}
    </div>
  )
}
