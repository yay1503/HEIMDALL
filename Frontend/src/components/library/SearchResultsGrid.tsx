import { AudioLines, Play, SearchX, X } from "lucide-react"
import { useEffect } from "react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { HighlightText } from "@/components/watch/HighlightText"
import {
  resolveMediaUrl,
  type CrossSearchResult,
  type MatchType,
  type SearchMode,
} from "@/lib/api"
import { cleanVideoTitle, formatDuration, formatScore } from "@/lib/format"
import { cn } from "@/lib/utils"

interface SearchResultsGridProps {
  query: string
  mode: SearchMode
  results: CrossSearchResult[]
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  onRetry: () => void
  onClear: () => void
}

const MODE_LABELS: Record<SearchMode, string> = {
  hybrid: "Hybrid",
  visual: "Visual",
  audio: "Audio",
}

const MATCH_META: Record<
  MatchType,
  { dotClass: string; badgeClass: string; label: string }
> = {
  both: {
    dotClass: "bg-[#FF4D00]",
    badgeClass: "border-[#FF4D00] bg-[#FF4D00]/10 text-[#FF4D00]",
    label: "Both",
  },
  visual: {
    dotClass: "bg-[#F2F2F3]",
    badgeClass: "border-[#242429] bg-[#0D0D0F] text-[#F2F2F3]",
    label: "Visual",
  },
  audio: {
    dotClass: "bg-[#9CA3AF]",
    badgeClass: "border-[#242429] bg-[#0D0D0F] text-[#9CA3AF]",
    label: "Audio",
  },
}

export function SearchResultsGrid({
  query,
  mode,
  results,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onClear,
}: SearchResultsGridProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (document.querySelector('[role="dialog"]')) return
      onClear()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClear])

  return (
    <section
      aria-label="Global search results"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242429] pb-2.5">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-sans text-sm font-medium text-[#F2F2F3]">
            Search results
          </h2>
          <span className="rounded-sm border border-[#242429] bg-[#18181D] px-1.5 py-0.5 font-sans text-[11px] font-medium text-[#FF4D00]">
            {MODE_LABELS[mode]}
          </span>
          {!isLoading && !isError && (
            <span className="font-sans text-xs tabular-nums text-[#71717A]">
              {results.length} {results.length === 1 ? "match" : "matches"} for
              &ldquo;{query}&rdquo;
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={onClear}
          className="font-sans text-xs font-medium text-[#A1A1AA] hover:border-[#FF4D00] hover:text-[#F2F2F3]"
        >
          <X data-icon="inline-start" />
          <span>Clear</span>
          <span className="ml-1 text-[10px] text-[#71717A]">Esc</span>
        </Button>
      </div>

      {isLoading && (
        <div className="divide-y divide-[#242429] rounded-sm border border-[#242429] bg-[#131317]">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-4 px-3.5 py-3">
              <Skeleton className="aspect-video w-32 shrink-0 rounded-sm bg-[#050507]" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-3.5 w-14" />
                  <Skeleton className="h-3.5 w-48" />
                </div>
                <Skeleton className="h-3 w-full max-w-2xl" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-sm border border-[#242429] bg-[#131317] p-6 text-center">
          <p className="text-xs font-medium text-[#F2F2F3]">
            Search request failed
          </p>
          <p className="max-w-md text-xs text-[#71717A]">
            {errorMessage ?? "Unable to reach the Heimdall search service."}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}

      {!isLoading && !isError && results.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-sm border border-[#242429] bg-[#131317] p-8 text-center">
          <SearchX className="size-4 text-[#71717A]" />
          <p className="text-xs font-medium text-[#F2F2F3]">
            No matching moments for &ldquo;{query}&rdquo;
          </p>
        </div>
      )}

      {!isLoading && !isError && results.length > 0 && (
        <div className="divide-y divide-[#242429] rounded-sm border border-[#242429] bg-[#131317]">
          {results.map((result, idx) => {
            const thumbUrl = resolveMediaUrl(result.thumbnail_path)
            const watchUrl = `/watch/${encodeURIComponent(
              result.video_id
            )}?t=${encodeURIComponent(
              String(result.timestamp_sec)
            )}&q=${encodeURIComponent(query)}`
            const meta = MATCH_META[result.match_type]
            const title = cleanVideoTitle(result.filename)

            return (
              <Link
                key={`${result.video_id}-${result.timestamp_sec}-${idx}`}
                to={watchUrl}
                className={cn(
                  "group flex flex-col gap-3 px-3.5 py-3 transition-colors sm:flex-row sm:items-center sm:gap-4",
                  "hover:bg-[#18181D] focus-visible:bg-[#18181D] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#FF4D00]"
                )}
              >
                <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-sm border border-[#242429] bg-[#050507] group-hover:border-[#FF4D00]">
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={`${title} at ${formatDuration(result.timestamp_sec)}`}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-1 text-[#71717A]">
                      <AudioLines className="size-4" />
                      <span className="font-sans text-[11px]">Audio</span>
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-hover:opacity-100">
                    <Play className="size-3.5 fill-[#F2F2F3] text-[#F2F2F3]" />
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-medium tabular-nums text-[#FF4D00]">
                      {formatDuration(result.timestamp_sec)}
                    </span>

                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-sans text-[11px] font-medium",
                        meta.badgeClass
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn("size-1", meta.dotClass)}
                      />
                      <span>{meta.label}</span>
                    </span>

                    <span className="truncate font-serif text-lg leading-none text-[#F5F5F7]">
                      {title}
                    </span>

                    <span className="ml-auto hidden font-mono text-[11px] tabular-nums text-[#71717A] sm:inline">
                      {formatScore(result.score)}
                    </span>
                  </div>

                  {result.text ? (
                    <p className="line-clamp-2 font-sans text-xs leading-relaxed text-[#A1A1AA]">
                      <HighlightText text={result.text} query={query} />
                    </p>
                  ) : (
                    <p className="font-sans text-xs text-[#71717A]">
                      Visual frame match &middot;{" "}
                      <span className="font-mono tabular-nums">
                        {formatDuration(result.start_sec)}
                      </span>
                    </p>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
