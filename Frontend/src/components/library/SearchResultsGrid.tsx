import { motion } from "framer-motion"
import { AudioLines, Play, SearchX, X } from "lucide-react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  resolveMediaUrl,
  type CrossSearchResult,
  type MatchType,
  type SearchMode,
} from "@/lib/api"
import { formatDuration, formatScore } from "@/lib/format"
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

function MatchBadge({ matchType }: { matchType: MatchType }) {
  if (matchType === "both") {
    return (
      <Badge
        variant="outline"
        className="bifrost-ring bg-[#0A0B0F]/85 font-mono text-[10px] tracking-wide text-foreground uppercase backdrop-blur-md"
      >
        Both
      </Badge>
    )
  }

  return (
    <Badge
      variant={matchType === "visual" ? "secondary" : "outline"}
      className="bg-[#0A0B0F]/80 font-mono text-[10px] tracking-wide uppercase backdrop-blur-md"
    >
      {matchType}
    </Badge>
  )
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
    <section aria-label="Cross-library search results" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-medium text-foreground">
            Search Results
          </h2>
          <Badge variant="outline" className="font-mono text-[11px] text-muted-foreground">
            {mode}
          </Badge>
          {!isLoading && !isError && (
            <span className="font-mono text-xs text-muted-foreground">
              {results.length} {results.length === 1 ? "hit" : "hits"} for &ldquo;{query}&rdquo;
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          <X data-icon="inline-start" />
          <span>Clear results</span>
        </Button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="glass-card flex flex-col gap-3 rounded-xl p-3"
            >
              <Skeleton className="aspect-video w-full rounded-lg" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="glass-card flex flex-col items-center justify-center gap-3 rounded-xl p-8 text-center">
          <p className="text-sm font-medium text-foreground">
            Search request failed
          </p>
          <p className="max-w-md text-xs text-muted-foreground">
            {errorMessage ?? "Unable to reach the Heimdall search service."}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry search
          </Button>
        </div>
      )}

      {!isLoading && !isError && results.length === 0 && (
        <div className="glass-card flex flex-col items-center justify-center gap-3 rounded-xl p-10 text-center">
          <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-white/4 text-muted-foreground">
            <SearchX className="size-5" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-foreground">
              No matching moments found
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              Try broadening your query or switching to Hybrid search across all frames and transcripts.
            </p>
          </div>
        </div>
      )}

      {!isLoading && !isError && results.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((result, idx) => {
            const thumbUrl = resolveMediaUrl(result.thumbnail_path)
            const watchUrl = `/watch/${encodeURIComponent(result.video_id)}?t=${encodeURIComponent(
              String(result.timestamp_sec)
            )}&q=${encodeURIComponent(query)}`

            return (
              <motion.div
                key={`${result.video_id}-${result.timestamp_sec}-${idx}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(idx * 0.03, 0.18) }}
              >
                <Link
                  to={watchUrl}
                  className={cn(
                    "glass-card group flex h-full flex-col overflow-hidden rounded-xl transition-colors",
                    "hover:border-white/15 hover:bg-white/[0.045]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bifrost-violet/70"
                  )}
                >
                  <div className="relative aspect-video w-full overflow-hidden border-b border-border bg-black/40">
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={`${result.filename} at ${formatDuration(result.timestamp_sec)}`}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
                        <AudioLines className="size-6 opacity-70" />
                        <span className="font-mono text-[11px] uppercase tracking-wider">
                          Transcript Hit
                        </span>
                      </div>
                    )}

                    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-2.5">
                      <span className="rounded-md border border-white/10 bg-[#0A0B0F]/80 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-foreground backdrop-blur-md">
                        {formatDuration(result.timestamp_sec)}
                      </span>
                      <MatchBadge matchType={result.match_type} />
                    </div>

                    <div className="pointer-events-none absolute right-2.5 bottom-2.5 flex size-7 items-center justify-center rounded-full border border-white/15 bg-[#0A0B0F]/80 text-foreground opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                      <Play className="size-3.5 fill-current" />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
                    <div className="flex flex-col gap-1.5">
                      <p className="truncate text-sm font-medium text-foreground">
                        {result.filename}
                      </p>
                      {result.text ? (
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          &ldquo;{result.text}&rdquo;
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground/75">
                          Visual frame match
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border pt-2 font-mono text-[11px] tabular-nums text-muted-foreground">
                      <span>
                        {formatDuration(result.start_sec)} &ndash; {formatDuration(result.end_sec)}
                      </span>
                      <span>RRF {formatScore(result.score)}</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      )}
    </section>
  )
}
