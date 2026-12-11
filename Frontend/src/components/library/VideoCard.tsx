import { Trash2 } from "lucide-react"
import type { MouseEvent } from "react"
import { Link } from "react-router-dom"

import { useUpload } from "@/components/upload/upload-context"
import { resolveMediaUrl, type VideoStatus, type VideoSummary } from "@/lib/api"
import { cleanVideoTitle, formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"

interface VideoCardProps {
  video: VideoSummary
  onRequestDelete?: (video: VideoSummary) => void
}

const SAMPLE_RATIOS = [0.15, 0.3, 0.45, 0.6, 0.75, 0.88] as const

const STATUS_LABELS: Record<string, string> = {
  ready: "Ready",
  processing: "Processing",
  pending: "Pending",
  failed: "Failed",
}

function StatusLed({ status }: { status: VideoStatus }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-1.5 shrink-0",
        status === "ready" && "bg-emerald-500",
        (status === "processing" || status === "pending") &&
          "animate-pulse bg-[#FF4D00]",
        status === "failed" && "bg-red-500",
        status !== "ready" &&
          status !== "processing" &&
          status !== "pending" &&
          status !== "failed" &&
          "bg-[#71717A]"
      )}
    />
  )
}

export function VideoCard({ video, onRequestDelete }: VideoCardProps) {
  const { openVideoStatus } = useUpload()

  const thumbnails = (video.preview_thumbnails ?? [])
    .slice(0, 6)
    .map((p) => resolveMediaUrl(p))

  const isReady = video.status === "ready"
  const isInProgress =
    video.status === "pending" || video.status === "processing"
  const isFailed = video.status === "failed"

  const title = cleanVideoTitle(video.filename)
  const statusLabel = STATUS_LABELS[video.status] ?? video.status

  const handleDeleteClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    onRequestDelete?.(video)
  }

  const metadataCore = (
    <div className="flex flex-col gap-2">
      <h3
        title={video.filename}
        className="font-serif text-[26px] leading-[1.15] font-normal tracking-[-0.01em] text-[#F5F5F7] transition-colors group-hover/meta:text-white"
      >
        {title}
      </h3>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <StatusLed status={video.status} />
        <span
          className={cn(
            "font-sans",
            isFailed ? "text-red-400" : "text-[#A1A1AA]"
          )}
        >
          {statusLabel}
        </span>
        <span className="text-[#52525B]">&middot;</span>
        <span className="font-mono tabular-nums text-[#A1A1AA]">
          {formatDuration(video.duration)}
        </span>
        {typeof video.frame_count === "number" && (
          <>
            <span className="text-[#52525B]">&middot;</span>
            <span className="font-sans tabular-nums text-[#71717A]">
              {video.frame_count} {video.frame_count === 1 ? "frame" : "frames"}
            </span>
          </>
        )}
      </div>

      {isFailed && video.error_message && (
        <p
          title={video.error_message}
          className="line-clamp-2 font-sans text-xs leading-relaxed text-red-400/90"
        >
          {video.error_message}
        </p>
      )}
    </div>
  )

  return (
    <article className="group grid grid-cols-1 gap-5 border-b border-[#242429] px-2 py-6 transition-colors hover:bg-[#121216] lg:grid-cols-[26fr_74fr] lg:items-start lg:gap-8">
      {/* Left Metadata Column (~26%) */}
      <div className="relative flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          {isReady ? (
            <Link
              to={`/watch/${encodeURIComponent(video.id)}`}
              className="group/meta block rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-[#FF4D00]"
            >
              {metadataCore}
            </Link>
          ) : isInProgress ? (
            <button
              type="button"
              onClick={() => openVideoStatus(video.id, video.filename)}
              className="group/meta block w-full rounded-sm text-left outline-none focus-visible:ring-1 focus-visible:ring-[#FF4D00]"
            >
              {metadataCore}
            </button>
          ) : (
            <div aria-disabled="true" className="cursor-default">
              {metadataCore}
            </div>
          )}
        </div>

        {onRequestDelete && (
          <button
            type="button"
            onClick={handleDeleteClick}
            aria-label={`Delete ${video.filename}`}
            title="Delete video"
            className={cn(
              "te-inset mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-sm border border-[#242429] bg-[#18181D] text-[#71717A] opacity-0 transition-opacity",
              "group-hover:opacity-100 focus-visible:opacity-100",
              "hover:border-red-500/60 hover:text-red-400",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500"
            )}
          >
            <Trash2 className="size-3" />
          </button>
        )}
      </div>

      {/* Right 35mm Filmstrip Column (~74%) */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
        {SAMPLE_RATIOS.map((ratio, idx) => {
          const thumbUrl = thumbnails[idx] ?? null
          const frameSec =
            video.duration && video.duration > 0
              ? Math.round(video.duration * ratio)
              : null
          const timecodeLabel = formatDuration(frameSec)

          const frameContent = (
            <div className="flex flex-col gap-1.5">
              <div
                className={cn(
                  "relative aspect-video w-full overflow-hidden rounded-sm border border-[#242429] bg-[#050507] transition-colors",
                  isReady && thumbUrl && "group-hover/frame:border-[#FF4D00]"
                )}
              >
                {thumbUrl ? (
                  <img
                    src={thumbUrl}
                    alt={`${title} frame ${idx + 1}`}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="relative size-full overflow-hidden bg-[#050507]">
                    {isInProgress && (
                      <div
                        aria-hidden="true"
                        className="filmstrip-scanline absolute inset-x-0 h-1/2"
                      />
                    )}
                    <div className="flex size-full items-center justify-center">
                      <span className="font-mono text-[10px] tabular-nums text-[#3F3F46]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <span
                className={cn(
                  "font-mono text-[11px] tabular-nums text-[#71717A] transition-colors",
                  isReady && thumbUrl && "group-hover/frame:text-[#FF4D00]"
                )}
              >
                {timecodeLabel}
              </span>
            </div>
          )

          if (isReady && thumbUrl) {
            const targetUrl = `/watch/${encodeURIComponent(
              video.id
            )}?t=${encodeURIComponent(String(frameSec ?? 0))}`

            return (
              <Link
                key={idx}
                to={targetUrl}
                aria-label={`Watch ${title} at ${timecodeLabel}`}
                className="group/frame block rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-[#FF4D00]"
              >
                {frameContent}
              </Link>
            )
          }

          if (isInProgress) {
            return (
              <button
                key={idx}
                type="button"
                onClick={() => openVideoStatus(video.id, video.filename)}
                aria-label={`Inspect ingestion status for ${title}`}
                className="block w-full rounded-sm text-left outline-none focus-visible:ring-1 focus-visible:ring-[#FF4D00]"
              >
                {frameContent}
              </button>
            )
          }

          return <div key={idx}>{frameContent}</div>
        })}
      </div>
    </article>
  )
}
