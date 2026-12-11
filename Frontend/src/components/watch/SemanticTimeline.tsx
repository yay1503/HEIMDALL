import { useMemo, useRef, useState, type PointerEvent } from "react"

import {
  resolveMediaUrl,
  type MatchType,
  type VideoFrame,
  type VideoSearchResult,
} from "@/lib/api"
import { formatDuration, formatScore } from "@/lib/format"
import { cn } from "@/lib/utils"

interface SemanticTimelineProps {
  currentTime: number
  duration: number
  frames: VideoFrame[]
  results: VideoSearchResult[]
  onSeek: (timestampSec: number) => void
  onSelectResult: (result: VideoSearchResult) => void
}

function findNearestFrame(
  frames: VideoFrame[],
  targetSec: number
): VideoFrame | null {
  if (frames.length === 0) return null
  if (frames.length === 1) return frames[0]
  if (targetSec <= frames[0].timestamp_sec) return frames[0]
  const last = frames[frames.length - 1]
  if (targetSec >= last.timestamp_sec) return last

  let lo = 0
  let hi = frames.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const midTs = frames[mid].timestamp_sec
    if (midTs === targetSec) return frames[mid]
    if (midTs < targetSec) {
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }

  const left = frames[Math.max(0, hi)]
  const right = frames[Math.min(frames.length - 1, lo)]
  return Math.abs(targetSec - left.timestamp_sec) <=
    Math.abs(right.timestamp_sec - targetSec)
    ? left
    : right
}

const MARKER_META: Record<
  MatchType,
  { color: string; label: string; widthPx: number; baseH: number; maxDeltaH: number; baseOpacity: number }
> = {
  both: {
    color: "#FF4D00",
    label: "Both",
    widthPx: 3,
    baseH: 16,
    maxDeltaH: 6,
    baseOpacity: 0.85,
  },
  visual: {
    color: "#F2F2F3",
    label: "Visual",
    widthPx: 2,
    baseH: 10,
    maxDeltaH: 5,
    baseOpacity: 0.65,
  },
  audio: {
    color: "#9CA3AF",
    label: "Audio",
    widthPx: 2,
    baseH: 9,
    maxDeltaH: 4,
    baseOpacity: 0.55,
  },
}

interface HoverState {
  xPx: number
  trackWidth: number
  timeSec: number
}

export function SemanticTimeline({
  currentTime,
  duration,
  frames,
  results,
  onSeek,
  onSelectResult,
}: SemanticTimelineProps) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [hoverState, setHoverState] = useState<HoverState | null>(null)
  const [hoveredResult, setHoveredResult] = useState<VideoSearchResult | null>(
    null
  )

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0
  const progressPct =
    safeDuration > 0
      ? Math.min(Math.max((currentTime / safeDuration) * 100, 0), 100)
      : 0

  const { minScore, maxScore } = useMemo(() => {
    if (results.length === 0) return { minScore: 0, maxScore: 1 }
    let min = Infinity
    let max = -Infinity
    for (const r of results) {
      if (r.score < min) min = r.score
      if (r.score > max) max = r.score
    }
    return { minScore: min, maxScore: max }
  }, [results])

  const computeTimeFromPointer = (clientX: number) => {
    const el = trackRef.current
    if (!el || safeDuration <= 0) return null
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return null
    const xPx = Math.min(Math.max(clientX - rect.left, 0), rect.width)
    const timeSec = (xPx / rect.width) * safeDuration
    return { xPx, trackWidth: rect.width, timeSec }
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (safeDuration <= 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setIsDragging(true)
    const info = computeTimeFromPointer(event.clientX)
    if (info) {
      setHoverState(info)
      onSeek(info.timeSec)
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const info = computeTimeFromPointer(event.clientX)
    if (!info) return
    setHoverState(info)
    if (isDragging) {
      onSeek(info.timeSec)
    }
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false)
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    }
  }

  const handlePointerLeave = () => {
    if (!isDragging) {
      setHoverState(null)
      setHoveredResult(null)
    }
  }

  const nearestFrame = useMemo(() => {
    if (!hoverState) return null
    return findNearestFrame(frames, hoverState.timeSec)
  }, [frames, hoverState])

  const previewThumbUrl = resolveMediaUrl(nearestFrame?.thumbnail_path)

  const popoverLeftPx = hoverState
    ? Math.min(
        Math.max(hoverState.xPx, 78),
        Math.max(78, hoverState.trackWidth - 78)
      )
    : 0

  return (
    <div className="shrink-0 border-t border-[#242429] bg-[#0D0D0F] px-4 py-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
          <span className="font-medium text-[#FF4D00]">
            {formatDuration(currentTime)}
          </span>
          <span className="text-[#71717A]">/</span>
          <span className="text-[#71717A]">{formatDuration(safeDuration)}</span>
        </div>

        {results.length > 0 && (
          <div className="flex items-center gap-3 font-sans text-[11px] text-[#71717A]">
            <span className="inline-flex items-center gap-1.5 text-[#FF4D00]">
              <span aria-hidden="true" className="size-1.5 bg-[#FF4D00]" />
              <span>Both</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#F2F2F3]">
              <span aria-hidden="true" className="size-1.5 bg-[#F2F2F3]" />
              <span>Visual</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#9CA3AF]">
              <span aria-hidden="true" className="size-1.5 bg-[#9CA3AF]" />
              <span>Audio</span>
            </span>
          </div>
        )}
      </div>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Semantic video timeline"
        aria-valuemin={0}
        aria-valuemax={Math.round(safeDuration)}
        aria-valuenow={Math.round(currentTime)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onKeyDown={(e) => {
          if (safeDuration <= 0) return
          if (e.key === "ArrowRight") {
            e.preventDefault()
            onSeek(Math.min(currentTime + 5, safeDuration))
          } else if (e.key === "ArrowLeft") {
            e.preventDefault()
            onSeek(Math.max(currentTime - 5, 0))
          }
        }}
        className={cn(
          "group relative flex h-6 w-full touch-none select-none items-center outline-none",
          safeDuration > 0 ? "cursor-pointer" : "cursor-default opacity-60",
          "focus-visible:ring-1 focus-visible:ring-[#FF4D00]"
        )}
      >
        {hoverState && (
          <div
            style={{ left: `${popoverLeftPx}px` }}
            className="pointer-events-none absolute bottom-full z-30 mb-2 flex w-38 -translate-x-1/2 flex-col overflow-hidden rounded-[3px] border border-[#FF4D00] bg-[#131317] p-1"
          >
            {previewThumbUrl && (
              <div className="aspect-video w-full overflow-hidden bg-[#050507]">
                <img
                  src={previewThumbUrl}
                  alt={`Preview at ${formatDuration(hoverState.timeSec)}`}
                  className="size-full object-cover"
                />
              </div>
            )}
            <div className="flex items-center justify-between gap-2 px-1 pt-1 font-mono text-[10px] tabular-nums">
              <span className="font-medium text-[#F2F2F3]">
                {formatDuration(hoverState.timeSec)}
              </span>
              {hoveredResult ? (
                <span
                  style={{ color: MARKER_META[hoveredResult.match_type].color }}
                >
                  {MARKER_META[hoveredResult.match_type].label}{" "}
                  {formatScore(hoveredResult.score)}
                </span>
              ) : (
                nearestFrame && (
                  <span className="text-[#71717A]">
                    @{formatDuration(nearestFrame.timestamp_sec)}
                  </span>
                )
              )}
            </div>
          </div>
        )}

        <div className="relative h-2 w-full bg-[#18181D]">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full bg-[#FF4D00]"
          />

          {hoverState && (
            <span
              aria-hidden="true"
              style={{ left: `${hoverState.xPx}px` }}
              className="pointer-events-none absolute -top-1.5 h-5 w-px -translate-x-1/2 bg-[#F2F2F3]/50"
            />
          )}

          {safeDuration > 0 &&
            results.map((result, idx) => {
              const markerPct = Math.min(
                Math.max((result.timestamp_sec / safeDuration) * 100, 0),
                100
              )
              const rel =
                maxScore > minScore
                  ? (result.score - minScore) / (maxScore - minScore)
                  : 1
              const cfg = MARKER_META[result.match_type]
              const tickHeightPx = Math.round(cfg.baseH + rel * cfg.maxDeltaH)
              const tickOpacity = cfg.baseOpacity + rel * (1 - cfg.baseOpacity)

              return (
                <button
                  key={`${result.timestamp_sec}-${result.match_type}-${idx}`}
                  type="button"
                  aria-label={`Jump to ${cfg.label} match at ${formatDuration(
                    result.timestamp_sec
                  )}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelectResult(result)
                  }}
                  onMouseEnter={() => setHoveredResult(result)}
                  onMouseLeave={() => setHoveredResult(null)}
                  style={{
                    left: `${markerPct}%`,
                    width: `${cfg.widthPx}px`,
                    height: `${tickHeightPx}px`,
                    opacity: tickOpacity,
                    backgroundColor: cfg.color,
                  }}
                  className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 transition-transform hover:z-20 hover:scale-x-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF4D00]"
                />
              )
            })}

          <span
            aria-hidden="true"
            style={{ left: `${progressPct}%` }}
            className="pointer-events-none absolute top-1/2 z-20 h-5 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-[#FF4D00]"
          />
        </div>
      </div>
    </div>
  )
}
