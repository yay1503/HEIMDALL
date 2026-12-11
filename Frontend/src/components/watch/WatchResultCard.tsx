import { motion } from "framer-motion"
import { AudioLines, Play } from "lucide-react"

import { Badge } from "@/components/ui/badge"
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

const WAVEFORM_BARS = [32, 56, 44, 76, 92, 62, 48, 84, 68, 40, 72, 52, 36]

function AudioWaveformPlaceholder() {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-2 bg-[#0D0F16] px-3">
      <div className="flex h-7 items-center gap-1">
        {WAVEFORM_BARS.map((heightPct, idx) => (
          <span
            key={idx}
            style={{ height: `${heightPct}%` }}
            className="w-1 rounded-full bg-[#8B5CF6]/45 transition-colors group-hover:bg-[#8B5CF6]/70"
          />
        ))}
      </div>
      <span className="inline-flex items-center gap-1 font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
        <AudioLines className="size-3 text-[#8B5CF6]" />
        <span>Audio</span>
      </span>
    </div>
  )
}

function MatchTypeBadge({ matchType }: { matchType: MatchType }) {
  if (matchType === "both") {
    return (
      <Badge
        variant="outline"
        className="border-[#F59E0B]/45 bg-[#F59E0B]/12 font-mono text-[10px] tracking-wide text-[#FCD34D] uppercase shadow-[0_0_14px_rgba(245,158,11,0.2)]"
      >
        Both
      </Badge>
    )
  }

  if (matchType === "visual") {
    return (
      <Badge
        variant="outline"
        className="border-[#06B6D4]/35 bg-[#06B6D4]/10 font-mono text-[10px] tracking-wide text-[#67E8F9] uppercase"
      >
        Visual
      </Badge>
    )
  }

  return (
    <Badge
      variant="outline"
      className="border-[#8B5CF6]/40 bg-[#8B5CF6]/12 font-mono text-[10px] tracking-wide text-[#C4B5FD] uppercase"
    >
      Audio
    </Badge>
  )
}

export function WatchResultCard({
  result,
  query,
  index,
  isActive = false,
  onSelect,
}: WatchResultCardProps) {
  const thumbUrl = resolveMediaUrl(result.thumbnail_path)

  return (
    <motion.button
      type="button"
      data-result-index={index}
      onClick={() => onSelect(result)}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.04, 0.28) }}
      className={cn(
        "glass-card group flex w-full items-stretch gap-3 rounded-xl p-2.5 text-left transition-colors",
        "hover:border-white/15 hover:bg-white/[0.05]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bifrost-violet/70",
        isActive && "border-white/20 bg-white/[0.06]"
      )}
    >
      <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg border border-border bg-black/40 sm:w-36">
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={`Frame at ${formatDuration(result.timestamp_sec)}`}
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <AudioWaveformPlaceholder />
        )}

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="flex size-7 items-center justify-center rounded-full border border-white/20 bg-[#0A0B0F]/85 text-foreground backdrop-blur-md">
            <Play className="size-3.5 fill-current" />
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-0.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded border border-border bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-foreground">
              {formatDuration(result.timestamp_sec)}
            </span>
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {formatScore(result.score)}
            </span>
          </div>

          <MatchTypeBadge matchType={result.match_type} />
        </div>

        {result.text ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            <HighlightText text={result.text} query={query} />
          </p>
        ) : (
          <p className="text-xs text-muted-foreground/75">
            Visual scene match at {formatDuration(result.timestamp_sec)}
          </p>
        )}
      </div>
    </motion.button>
  )
}
