import { AudioLines, SearchX, X } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  resolveMediaUrl,
  type CrossSearchResult,
  type MatchType,
  type SearchMode,
} from "@/lib/api"
import { formatDuration, formatScore, stripVideoExtension } from "@/lib/format"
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
  return (
    <section
      aria-label="Cross-library search results"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1C1F26] pb-2.5">
        <div className="flex items-center gap-3">
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#E5E7EB] uppercase">
            INDEX HITS
          </h2>
          <span className="rounded-sm border border-[#1C1F26] bg-[#111318] px-1.5 py-0.5 font-mono text-[10px] text-[#F59E0B] uppercase">
            {mode}
          </span>
          {!isLoading && !isError && (
            <span className="font-mono text-[11px] tabular-nums text-[#6B7280]">
              {results.length} {results.length === 1 ? "MATCH" : "MATCHES"} FOR
              &ldquo;{query}&rdquo;
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onClear}
          className="font-mono text-[11px] text-[#6B7280] hover:text-[#E5E7EB]"
        >
          <X data-icon="inline-start" />
          <span>CLEAR</span>
        </Button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col overflow-hidden rounded-sm border border-[#1C1F26] bg-[#111318]"
            >
              <Skeleton className="aspect-video w-full rounded-none" />
              <div className="flex flex-col gap-1.5 p-2.5">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-sm border border-[#1C1F26] bg-[#111318] p-6 text-center">
          <p className="text-xs font-medium text-[#E5E7EB]">
            Search request failed
          </p>
          <p className="max-w-md font-mono text-[11px] text-[#6B7280]">
            {errorMessage ?? "Unable to reach the Heimdall search service."}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}

      {!isLoading && !isError && results.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-sm border border-[#1C1F26] bg-[#111318] p-8 text-center">
          <SearchX className="size-4 text-[#6B7280]" />
          <p className="text-xs font-medium text-[#E5E7EB]">
            No matching moments for &ldquo;{query}&rdquo;
          </p>
        </div>
      )}

      {!isLoading && !isError && results.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.map((result, idx) => {
            const thumbUrl = resolveMediaUrl(result.thumbnail_path)
            const watchUrl = `/watch/${encodeURIComponent(
              result.video_id
            )}?t=${encodeURIComponent(
              String(result.timestamp_sec)
            )}&q=${encodeURIComponent(query)}`
            const meta = MATCH_META[result.match_type]

            return (
              <Link
                key={`${result.video_id}-${result.timestamp_sec}-${idx}`}
                to={watchUrl}
                className={cn(
                  "group flex flex-col overflow-hidden rounded-sm border border-[#1C1F26] bg-[#111318] transition-colors",
                  "hover:border-[#F59E0B]/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F59E0B]"
                )}
              >
                <div className="relative aspect-video w-full overflow-hidden border-b border-[#1C1F26] bg-[#050507]">
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={`${result.filename} at ${formatDuration(
                        result.timestamp_sec
                      )}`}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-1.5 text-[#6B7280]">
                      <AudioLines className="size-4" />
                      <span className="font-mono text-[10px] uppercase">
                        AUDIO SEGMENT
                      </span>
                    </div>
                  )}

                  <span className="absolute bottom-1.5 left-1.5 rounded-sm border border-[#1C1F26] bg-[#0A0B0E]/90 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#E5E7EB]">
                    {formatDuration(result.timestamp_sec)}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-medium text-[#E5E7EB]">
                        {stripVideoExtension(result.filename)}
                      </p>
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 font-mono text-[10px]",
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
                      <p className="line-clamp-2 text-[11px] leading-relaxed text-[#6B7280]">
                        {result.text}
                      </p>
                    ) : (
                      <p className="font-mono text-[10px] text-[#6B7280]">
                        Visual frame match
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-[#1C1F26] pt-1.5 font-mono text-[10px] tabular-nums text-[#6B7280]">
                    <span>
                      {formatDuration(result.start_sec)}&ndash;
                      {formatDuration(result.end_sec)}
                    </span>
                    <span>RRF {formatScore(result.score)}</span>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
