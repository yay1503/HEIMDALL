import { AudioLines, Play } from "lucide-react"

import { HighlightText } from "@/components/watch/HighlightText"
import {
  resolveMediaUrl,
  type MatchType,
  type VideoSearchResult,
} from "@/lib/api"
import { formatDuration, formatScore } from "@/lib/format"
import { cn } from "@/lib/utils"

interface WatchResultCardProps {
  result: VideoSearchResult
  query: string
  index: number
  isActive?: boolean
  onSelect: (result: VideoSearchResult) => void
}

const WAVEFORM_BARS = [28, 52, 38, 72, 88, 58, 44, 80, 64, 36, 68, 48, 32]

function AudioWaveformPlaceholder() {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-1 bg-[#050507] px-2">
      <div className="flex h-5 items-center gap-0.5">
        {WAVEFORM_BARS.map((heightPct, idx) => (
          <span
            key={idx}
            style={{ height: `${heightPct}%` }}
            className="w-0.5 bg-[#A78BFA]/55"
          />
        ))}
      </div>
      <span className="inline-flex items-center gap-1 font-mono text-[9px] tracking-wider text-[#6B7280] uppercase">
        <AudioLines className="size-2.5 text-[#A78BFA]" />
        <span>AUD</span>
      </span>
    </div>
  )
}

const MATCH_META: Record<
  MatchType,
  { dotClass: string; textClass: string; label: string }
> = {
  both: {
    dotClass: "bg-[#F59E0B]",
    textClass: "text-[#F59E0B]",
    label: "BOTH",
  },
  visual: {
    dotClass: "bg-[#22D3EE]",
    textClass: "text-[#22D3EE]",
    label: "VIS",
  },
  audio: {
    dotClass: "bg-[#A78BFA]",
    textClass: "text-[#A78BFA]",
    label: "AUD",
  },
}

export function WatchResultCard({
  result,
  query,
  index,
  isActive = false,
  onSelect,
}: WatchResultCardProps) {
  const thumbUrl = resolveMediaUrl(result.thumbnail_path)
  const meta = MATCH_META[result.match_type]

  return (
    <button
      type="button"
      data-result-index={index}
      onClick={() => onSelect(result)}
      className={cn(
        "group flex w-full items-start gap-3 border-b border-[#1C1F26] px-3.5 py-2.5 text-left transition-colors",
        "hover:bg-[#14171F] focus-visible:bg-[#14171F] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#F59E0B]",
        isActive && "border-l-2 border-l-[#F59E0B] bg-[#111318]"
      )}
    >
      <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-sm border border-[#1C1F26] bg-[#050507]">
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={`Frame at ${formatDuration(result.timestamp_sec)}`}
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <AudioWaveformPlaceholder />
        )}

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-hover:opacity-100">
          <Play className="size-3.5 fill-[#E5E7EB] text-[#E5E7EB]" />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
            <span
              className={cn(
                "font-medium",
                isActive ? "text-[#F59E0B]" : "text-[#E5E7EB]"
              )}
            >
              {formatDuration(result.timestamp_sec)}
            </span>
            <span className="text-[#6B7280]">{formatScore(result.score)}</span>
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1 font-mono text-[10px]",
              meta.textClass
            )}
          >
            <span
              aria-hidden="true"
              className={cn("size-1.5 rounded-full", meta.dotClass)}
            />
            <span>{meta.label}</span>
          </span>
        </div>

        {result.text ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-[#9CA3AF]">
            <HighlightText text={result.text} query={query} />
          </p>
        ) : (
          <p className="font-mono text-[10px] text-[#6B7280]">
            Visual frame match · {formatDuration(result.timestamp_sec)}
          </p>
        )}
      </div>
    </button>
  )
}
