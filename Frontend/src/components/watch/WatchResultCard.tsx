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
            className="w-0.5 bg-[#9CA3AF]/60"
          />
        ))}
      </div>
      <span className="inline-flex items-center gap-1 font-sans text-[10px] text-[#9CA3AF]">
        <AudioLines className="size-2.5 text-[#9CA3AF]" />
        <span>Audio</span>
      </span>
    </div>
  )
}

const MATCH_META: Record<
  MatchType,
  { badgeClass: string; dotClass: string; label: string }
> = {
  both: {
    badgeClass: "border-[#FF4D00] bg-[#FF4D00]/10 text-[#FF4D00]",
    dotClass: "bg-[#FF4D00]",
    label: "Both",
  },
  visual: {
    badgeClass: "border-[#242429] bg-[#131317] text-[#F2F2F3]",
    dotClass: "bg-[#F2F2F3]",
    label: "Visual",
  },
  audio: {
    badgeClass: "border-[#242429] bg-[#131317] text-[#9CA3AF]",
    dotClass: "bg-[#9CA3AF]",
    label: "Audio",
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
        "group flex w-full items-start gap-3 border-b border-[#242429] px-3.5 py-2.5 text-left transition-colors",
        "hover:bg-[#16161C] focus-visible:bg-[#16161C] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#FF4D00]",
        isActive && "border-l-2 border-l-[#FF4D00] bg-[#16161C]"
      )}
    >
      <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-sm border border-[#242429] bg-[#050507] group-hover:border-[#FF4D00]">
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
          <Play className="size-3.5 fill-[#F2F2F3] text-[#F2F2F3]" />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
            <span className="font-medium text-[#FF4D00]">
              {formatDuration(result.timestamp_sec)}
            </span>
            <span className="text-[#71717A]">{formatScore(result.score)}</span>
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-sans text-[10px] font-medium",
              meta.badgeClass
            )}
          >
            <span aria-hidden="true" className={cn("size-1", meta.dotClass)} />
            <span>{meta.label}</span>
          </span>
        </div>

        {result.text ? (
          <p className="line-clamp-2 font-sans text-xs leading-relaxed text-[#A1A1AA]">
            <HighlightText text={result.text} query={query} />
          </p>
        ) : (
          <p className="font-sans text-[11px] text-[#71717A]">
            Visual frame match &middot;{" "}
            <span className="font-mono tabular-nums">
              {formatDuration(result.timestamp_sec)}
            </span>
          </p>
        )}
      </div>
    </button>
  )
}
