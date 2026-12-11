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
      <div className="divide-y divide-[#1C1F26]">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="flex items-start gap-3 px-3.5 py-2.5">
            <Skeleton className="h-3.5 w-11 shrink-0" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2.5 p-6 text-center">
        <p className="text-xs font-medium text-[#E5E7EB]">
          Failed to load transcript
        </p>
        <p className="max-w-xs font-mono text-[11px] text-[#6B7280]">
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
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <AudioLines className="size-4 text-[#6B7280]" />
        <p className="text-xs font-medium text-[#E5E7EB]">
          No transcript segments
        </p>
        <p className="max-w-xs font-mono text-[11px] text-[#6B7280]">
          No spoken audio segments were indexed for this asset.
        </p>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {isManualScrolling && activeIndex >= 0 && (
        <div className="flex items-center justify-between gap-2 border-b border-[#1C1F26] bg-[#111318] px-3.5 py-1.5">
          <span className="font-mono text-[10px] text-[#6B7280] uppercase">
            Auto-scroll paused
          </span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={handleResumeAutoScroll}
            className="h-6 font-mono text-[10px] text-[#F59E0B] hover:text-[#F59E0B]"
          >
            <LocateFixed data-icon="inline-start" />
            <span>FOLLOW</span>
          </Button>
        </div>
      )}

      <div
        ref={scrollContainerRef}
        onWheel={markManualScroll}
        onTouchMove={markManualScroll}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            markManualScroll()
          }
        }}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto"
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
                "group flex w-full items-start gap-3 border-b border-[#1C1F26] px-3.5 py-2 text-left transition-colors",
                "hover:bg-[#14171F] focus-visible:bg-[#14171F] focus-visible:outline-none",
                isActive && "border-l-2 border-l-[#F59E0B] bg-[#111318]"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 shrink-0 font-mono text-[11px] tabular-nums",
                  isActive
                    ? "font-medium text-[#F59E0B]"
                    : "text-[#6B7280] group-hover:text-[#E5E7EB]"
                )}
              >
                {formatDuration(segment.start_sec)}
              </span>

              <p
                className={cn(
                  "text-xs leading-relaxed",
                  isActive
                    ? "text-[#E5E7EB]"
                    : "text-[#9CA3AF] group-hover:text-[#E5E7EB]"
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
