import { motion } from "framer-motion"
import {
  AudioLines,
  Eye,
  FileText,
  Layers,
  Search,
  SearchX,
  Sparkles,
  X,
} from "lucide-react"
import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TranscriptPanel } from "@/components/watch/TranscriptPanel"
import { WatchResultCard } from "@/components/watch/WatchResultCard"
import type {
  SearchMode,
  TranscriptSegment,
  VideoSearchResult,
  VideoStatus,
} from "@/lib/api"
import { cn } from "@/lib/utils"

type RightPanelTab = "results" | "transcript"

interface WatchSearchPanelProps {
  inputValue: string
  onInputChange: (value: string) => void
  submittedQuery: string
  mode: SearchMode
  onModeChange: (mode: SearchMode) => void
  onSubmit: (query: string) => void
  onClear: () => void
  results: VideoSearchResult[]
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  errorMessage?: string
  onRetry: () => void
  onSelectResult: (result: VideoSearchResult) => void
  activeTimestamp: number | null
  videoStatus?: VideoStatus
  segments: TranscriptSegment[]
  isTranscriptLoading: boolean
  isTranscriptError: boolean
  transcriptErrorMessage?: string
  onRetryTranscript: () => void
  currentTime: number
  onSeekSegment: (startSec: number) => void
}

const MODE_OPTIONS: Array<{
  value: SearchMode
  label: string
  icon: typeof Layers
}> = [
  { value: "hybrid", label: "Hybrid", icon: Layers },
  { value: "visual", label: "Visual", icon: Eye },
  { value: "audio", label: "Audio", icon: AudioLines },
]

export function WatchSearchPanel({
  inputValue,
  onInputChange,
  submittedQuery,
  mode,
  onModeChange,
  onSubmit,
  onClear,
  results,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  onRetry,
  onSelectResult,
  activeTimestamp,
  videoStatus,
  segments,
  isTranscriptLoading,
  isTranscriptError,
  transcriptErrorMessage,
  onRetryTranscript,
  currentTime,
  onSeekSegment,
}: WatchSearchPanelProps) {
  const [isFocused, setIsFocused] = useState(false)
  const [activeTab, setActiveTab] = useState<RightPanelTab>("results")
  const isVideoReady = videoStatus === undefined || videoStatus === "ready"

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = inputValue.trim()
    if (!trimmed || !isVideoReady) return
    setActiveTab("results")
    onSubmit(trimmed)
  }

  return (
    <aside
      aria-label="In-video search and transcript"
      className="glass-card flex flex-col overflow-hidden rounded-xl lg:h-[calc(100vh-10rem)]"
    >
      <div className="flex flex-col gap-3 border-b border-border p-4">
        <form onSubmit={handleSubmit}>
          <div
            className={cn(
              "glass-card relative flex items-center gap-2 rounded-xl px-3 py-1.5 transition-colors",
              isFocused
                ? "bifrost-ring bg-white/[0.045]"
                : "hover:border-white/15"
            )}
          >
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              id="watch-search-input"
              type="text"
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              disabled={!isVideoReady}
              placeholder={
                isVideoReady
                  ? "Find a frame or spoken phrase..."
                  : "Waiting for video indexing..."
              }
              aria-label="Search inside this video"
              className="h-8 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />

            {inputValue.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={onClear}
                aria-label="Clear search"
                className="text-muted-foreground hover:text-foreground"
              >
                <X />
              </Button>
            )}

            <Button
              type="submit"
              size="xs"
              disabled={!isVideoReady || inputValue.trim().length === 0 || isFetching}
              className="shrink-0 px-2.5 text-xs"
            >
              <span>{isFetching ? "..." : "Go"}</span>
            </Button>
          </div>
        </form>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as RightPanelTab)}
        >
          <TabsList className="grid h-9 w-full grid-cols-2 rounded-xl border border-border bg-white/[0.02] p-1">
            <TabsTrigger
              value="results"
              className="rounded-lg text-xs font-medium data-active:bg-white/[0.07] data-active:text-foreground data-active:shadow-none"
            >
              <Sparkles data-icon="inline-start" />
              <span>Search Results</span>
              {submittedQuery && !isLoading && !isError && (
                <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                  {results.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="transcript"
              className="rounded-lg text-xs font-medium data-active:bg-white/[0.07] data-active:text-foreground data-active:shadow-none"
            >
              <FileText data-icon="inline-start" />
              <span>Transcript</span>
              {segments.length > 0 && (
                <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                  {segments.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {activeTab === "results" && (
          <div
            role="tablist"
            aria-label="Search modality"
            className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-white/[0.02] p-1"
          >
            {MODE_OPTIONS.map((option) => {
              const Icon = option.icon
              const isSelected = mode === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onModeChange(option.value)}
                  className={cn(
                    "relative inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors outline-none",
                    "focus-visible:ring-2 focus-visible:ring-bifrost-cyan/70",
                    isSelected
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="watch-search-mode-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="bifrost-ring absolute inset-0 rounded-lg bg-white/[0.07]"
                    />
                  )}
                  <Icon className="relative z-10 size-3.5" />
                  <span className="relative z-10">{option.label}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {activeTab === "transcript" ? (
        <TranscriptPanel
          segments={segments}
          currentTime={currentTime}
          isLoading={isTranscriptLoading}
          isError={isTranscriptError}
          errorMessage={transcriptErrorMessage}
          onRetry={onRetryTranscript}
          onSeekSegment={onSeekSegment}
          highlightQuery={submittedQuery}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-4">
          {!isVideoReady && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border p-6 text-center">
              <p className="text-sm font-medium text-foreground">
                Video status: {videoStatus}
              </p>
              <p className="max-w-xs text-xs text-muted-foreground">
                In-video multimodal search unlocks once frame and transcript embeddings finish indexing.
              </p>
            </div>
          )}

          {isVideoReady && !submittedQuery && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border p-6 text-center">
              <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-white/[0.04] text-muted-foreground">
                <Sparkles className="size-4" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">
                  Jump to any moment
                </p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  Query visual frames, spoken dialogue, or both with RRF ranking.
                </p>
              </div>
            </div>
          )}

          {isVideoReady &&
            submittedQuery &&
            (isLoading || (isFetching && results.length === 0)) && (
              <div className="flex flex-col gap-2.5">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="glass-card flex items-stretch gap-3 rounded-xl p-2.5"
                  >
                    <Skeleton className="aspect-video w-32 shrink-0 rounded-lg sm:w-36" />
                    <div className="flex flex-1 flex-col justify-between gap-2 py-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-12 rounded-full" />
                      </div>
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  </div>
                ))}
              </div>
            )}

          {isVideoReady && submittedQuery && !isLoading && isError && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-border bg-white/[0.02] p-6 text-center">
              <p className="text-sm font-medium text-foreground">
                Search failed
              </p>
              <p className="max-w-xs text-xs text-muted-foreground">
                {errorMessage ?? "Could not run search for this video."}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                Retry
              </Button>
            </div>
          )}

          {isVideoReady &&
            submittedQuery &&
            !isLoading &&
            !isFetching &&
            !isError &&
            results.length === 0 && (
              <div className="flex flex-1 flex-col items-center justify-center gap-2.5 rounded-xl border border-border bg-white/[0.02] p-6 text-center">
                <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-white/[0.04] text-muted-foreground">
                  <SearchX className="size-4" />
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-medium text-foreground">
                    No moments matched &ldquo;{submittedQuery}&rdquo;
                  </p>
                  <p className="max-w-xs text-xs text-muted-foreground">
                    Try another phrase or switch search modality above.
                  </p>
                </div>
              </div>
            )}

          {isVideoReady &&
            submittedQuery &&
            !isLoading &&
            !isError &&
            results.length > 0 && (
              <div
                key={`${submittedQuery}-${mode}`}
                className="flex flex-col gap-2.5"
              >
                {results.map((result, idx) => (
                  <WatchResultCard
                    key={`${result.timestamp_sec}-${result.match_type}-${idx}`}
                    result={result}
                    query={submittedQuery}
                    index={idx}
                    isActive={
                      activeTimestamp !== null &&
                      Math.abs(activeTimestamp - result.timestamp_sec) < 0.25
                    }
                    onSelect={onSelectResult}
                  />
                ))}
              </div>
            )}
        </div>
      )}
    </aside>
  )
}
