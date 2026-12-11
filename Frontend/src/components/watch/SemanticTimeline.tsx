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

const MARKER_STYLES: Record<
  MatchType,
  { color: string; glow: string; label: string }
> = {
  both: {
    color: "#F59E0B",
    glow: "rgba(245, 158, 11, 0.75)",
    label: "Both",
  },
  visual: {
    color: "#06B6D4",
    glow: "rgba(6, 182, 212, 0.75)",
    label: "Visual",
  },
  audio: {
    color: "#8B5CF6",
    glow: "rgba(139, 92, 246, 0.75)",
    label: "Audio",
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
    <div className="glass-card flex flex-col gap-2.5 rounded-xl px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span className="font-medium text-foreground">
            {formatDuration(currentTime)}
          </span>
          <span className="text-muted-foreground">/</span>
          <span className="text-muted-foreground">
            {formatDuration(safeDuration)}
          </span>
        </div>

        {results.length > 0 && (
          <div className="flex items-center gap-3 font-mono text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-[#F59E0B] shadow-[0_0_8px_rgba(245,158,11,0.75)]"
              />
              <span>Both</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-[#06B6D4] shadow-[0_0_8px_rgba(6,182,212,0.75)]"
              />
              <span>Visual</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-[#8B5CF6] shadow-[0_0_8px_rgba(139,92,246,0.75)]"
              />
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
          "group relative flex h-8 w-full touch-none select-none items-center rounded-md outline-none",
          safeDuration > 0 ? "cursor-pointer" : "cursor-default opacity-60",
          "focus-visible:ring-2 focus-visible:ring-bifrost-cyan/70"
        )}
      >
        {hoverState && (
          <div
            style={{ left: `${popoverLeftPx}px` }}
            className="pointer-events-none absolute bottom-full z-30 mb-2.5 flex w-38 -translate-x-1/2 flex-col overflow-hidden rounded-lg border border-white/15 bg-[#0D0F16]/95 p-1 backdrop-blur-md"
          >
            {previewThumbUrl && (
              <div className="aspect-video w-full overflow-hidden rounded-sm bg-black">
                <img
                  src={previewThumbUrl}
                  alt={`Preview at ${formatDuration(hoverState.timeSec)}`}
                  className="size-full object-cover"
                />
              </div>
            )}
            <div className="flex items-center justify-between gap-2 px-1.5 py-1 font-mono text-[10px] tabular-nums">
              <span className="font-medium text-foreground">
                {formatDuration(hoverState.timeSec)}
              </span>
              {hoveredResult ? (
                <span
                  style={{ color: MARKER_STYLES[hoveredResult.match_type].color }}
                >
                  {MARKER_STYLES[hoveredResult.match_type].label}{" "}
                  {formatScore(hoveredResult.score)}
                </span>
              ) : (
                nearestFrame && (
                  <span className="text-muted-foreground">
                    @{formatDuration(nearestFrame.timestamp_sec)}
                  </span>
                )
              )}
            </div>
          </div>
        )}

        <div className="relative h-1.5 w-full overflow-visible rounded-full bg-white/10 transition-[height] group-hover:h-2">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full rounded-full bg-foreground/80"
          />

          {hoverState && (
            <span
              aria-hidden="true"
              style={{ left: `${hoverState.xPx}px` }}
              className="pointer-events-none absolute -top-1.5 h-4.5 w-px -translate-x-1/2 bg-white/50"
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
              const styleCfg = MARKER_STYLES[result.match_type]
              const dotSizePx = Math.round(8 + rel * 5)
              const glowSpreadPx = Math.round(6 + rel * 10)
              const markerOpacity = 0.65 + rel * 0.35

              return (
                <button
                  key={`${result.timestamp_sec}-${result.match_type}-${idx}`}
                  type="button"
                  aria-label={`Jump to ${styleCfg.label} match at ${formatDuration(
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
                    width: `${dotSizePx}px`,
                    height: `${dotSizePx}px`,
                    opacity: markerOpacity,
                    backgroundColor: styleCfg.color,
                    boxShadow: `0 0 ${glowSpreadPx}px ${styleCfg.glow}`,
                  }}
                  className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0A0B0F] transition-transform hover:z-20 hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                />
              )
            })}

          <span
            aria-hidden="true"
            style={{ left: `${progressPct}%` }}
            className="pointer-events-none absolute top-1/2 z-20 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0A0B0F] bg-foreground opacity-0 transition-opacity group-hover:opacity-100"
          />
        </div>
      </div>
    </div>
  )
}
