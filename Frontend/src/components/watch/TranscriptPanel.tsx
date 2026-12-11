import { AudioLines, LocateFixed } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { HighlightText } from "@/components/watch/HighlightText"
import type { TranscriptSegment } from "@/lib/api"
import { formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"

interface TranscriptPanelProps {
  segments: TranscriptSegment[]
  currentTime: number
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  onRetry: () => void
  onSeekSegment: (startSec: number) => void
  highlightQuery?: string
}

export function TranscriptPanel({
  segments,
  currentTime,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onSeekSegment,
  highlightQuery = "",
}: TranscriptPanelProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const activeRowRef = useRef<HTMLButtonElement | null>(null)
  const manualTimeoutRef = useRef<number | null>(null)
  const [isManualScrolling, setIsManualScrolling] = useState(false)

  const activeIndex = useMemo(() => {
    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i]
      if (currentTime >= seg.start_sec && currentTime <= seg.end_sec) {
        return i
      }
    }
    return -1
  }, [segments, currentTime])

  const markManualScroll = () => {
    setIsManualScrolling(true)
    if (manualTimeoutRef.current !== null) {
      window.clearTimeout(manualTimeoutRef.current)
    }
    manualTimeoutRef.current = window.setTimeout(() => {
      setIsManualScrolling(false)
      manualTimeoutRef.current = null
    }, 4500)
  }

  useEffect(() => {
    return () => {
      if (manualTimeoutRef.current !== null) {
        window.clearTimeout(manualTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (isManualScrolling || activeIndex < 0 || !activeRowRef.current) {
      return
    }
    activeRowRef.current.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    })
  }, [activeIndex, isManualScrolling])

  const handleResumeAutoScroll = () => {
    if (manualTimeoutRef.current !== null) {
      window.clearTimeout(manualTimeoutRef.current)
      manualTimeoutRef.current = null
    }
    setIsManualScrolling(false)
    if (activeRowRef.current) {
      activeRowRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      })
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2.5 p-4">
        {Array.from({ length: 7 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-start gap-3 rounded-lg border border-border bg-white/[0.02] p-3"
          >
            <Skeleton className="h-4 w-12 shrink-0" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm font-medium text-foreground">
          Failed to load transcript
        </p>
        <p className="max-w-xs text-xs text-muted-foreground">
          {errorMessage ?? "Could not fetch transcript segments."}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      </div>
    )
  }

  if (segments.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2.5 p-6 text-center">
        <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-white/[0.04] text-muted-foreground">
          <AudioLines className="size-4" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-foreground">
            No transcript segments
          </p>
          <p className="max-w-xs text-xs text-muted-foreground">
            No spoken audio segments were indexed for this video.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {isManualScrolling && activeIndex >= 0 && (
        <div className="flex items-center justify-between gap-2 border-b border-border bg-[#0D0F16]/90 px-4 py-2 backdrop-blur-md">
          <span className="font-mono text-[11px] text-muted-foreground">
            Auto-scroll paused
          </span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={handleResumeAutoScroll}
            className="h-6 text-[11px] text-foreground"
          >
            <LocateFixed data-icon="inline-start" />
            <span>Follow</span>
          </Button>
        </div>
      )}

      <div
        ref={scrollContainerRef}
        onWheel={markManualScroll}
        onTouchMove={markManualScroll}
        onPointerDown={(e) => {
          // Detect dragging the container's scrollbar directly
          if (e.target === e.currentTarget) {
            markManualScroll()
          }
        }}
        className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-4"
      >
        {segments.map((segment, idx) => {
          const isActive = idx === activeIndex
          return (
            <button
              key={`${segment.start_sec}-${idx}`}
              ref={isActive ? activeRowRef : undefined}
              type="button"
              onClick={() => onSeekSegment(segment.start_sec)}
              className={cn(
                "group flex w-full items-start gap-3 rounded-lg border border-transparent px-3 py-2 text-left transition-colors",
                "hover:border-border hover:bg-white/[0.04]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bifrost-cyan/70",
                isActive &&
                  "border-white/10 border-l-2 border-l-[#06B6D4] bg-white/[0.06]"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors",
                  isActive
                    ? "bg-[#06B6D4]/15 font-medium text-[#67E8F9]"
                    : "bg-white/[0.03] text-muted-foreground group-hover:text-foreground"
                )}
              >
                {formatDuration(segment.start_sec)}
              </span>

              <p
                className={cn(
                  "text-xs leading-relaxed transition-colors",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground group-hover:text-foreground/90"
                )}
              >
                {highlightQuery ? (
                  <HighlightText text={segment.text} query={highlightQuery} />
                ) : (
                  segment.text
                )}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}
