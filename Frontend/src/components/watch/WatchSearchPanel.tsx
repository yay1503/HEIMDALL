import { Search, SearchX, X } from "lucide-react"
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

const MODE_OPTIONS: Array<{ value: SearchMode; label: string }> = [
  { value: "hybrid", label: "HYB" },
  { value: "visual", label: "VIS" },
  { value: "audio", label: "AUD" },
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
      aria-label="Asset inspector"
      className="flex h-full min-h-0 flex-col bg-[#0F0F13]"
    >
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as RightPanelTab)}
        className="shrink-0 gap-0 border-b border-[#242429]"
      >
        <TabsList
          variant="line"
          className="grid h-10 w-full grid-cols-2 gap-0 rounded-none bg-[#0D0D0F] p-0"
        >
          <TabsTrigger
            value="results"
            className="h-full rounded-none border-r border-[#242429] font-mono text-[11px] font-semibold tracking-[0.12em] text-[#71717A] uppercase after:bottom-0 after:h-[2px] after:bg-[#FF4D00] data-active:bg-[#0F0F13] data-active:text-[#F2F2F3]"
          >
            <span>SEARCH</span>
            {submittedQuery && !isLoading && !isError && (
              <span className="ml-1.5 font-mono text-[10px] tabular-nums text-[#FF4D00]">
                {results.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="transcript"
            className="h-full rounded-none font-mono text-[11px] font-semibold tracking-[0.12em] text-[#71717A] uppercase after:bottom-0 after:h-[2px] after:bg-[#FF4D00] data-active:bg-[#0F0F13] data-active:text-[#F2F2F3]"
          >
            <span>TRANSCRIPT</span>
            {segments.length > 0 && (
              <span className="ml-1.5 font-mono text-[10px] tabular-nums text-[#71717A]">
                {segments.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {activeTab === "results" && (
        <div className="flex shrink-0 flex-col gap-2 border-b border-[#242429] bg-[#0F0F13] p-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <div className="te-inset flex flex-1 items-center rounded-sm border border-[#242429] bg-[#131317] transition-colors focus-within:border-[#FF4D00]">
              <Search className="ml-2.5 size-3.5 shrink-0 text-[#71717A]" />
              <input
                id="watch-search-input"
                type="text"
                value={inputValue}
                onChange={(e) => onInputChange(e.target.value)}
                disabled={!isVideoReady}
                placeholder={
                  isVideoReady
                    ? "Query frames or dialogue..."
                    : "Waiting for asset indexing..."
                }
                aria-label="Search inside this asset"
                className="h-7 w-full bg-transparent px-2 text-xs text-[#F2F2F3] placeholder:text-[#71717A] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              />

              {inputValue.length > 0 && (
                <button
                  type="button"
                  onClick={onClear}
                  aria-label="Clear search"
                  className="mr-1 inline-flex size-5 items-center justify-center rounded-sm text-[#71717A] hover:text-[#F2F2F3]"
                >
                  <X className="size-3" />
                </button>
              )}

              <div
                role="tablist"
                aria-label="Search modality"
                className="flex shrink-0 items-center gap-0.5 border-l border-[#242429] px-1"
              >
                {MODE_OPTIONS.map((option) => {
                  const isSelected = mode === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => onModeChange(option.value)}
                      className={cn(
                        "rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-medium transition-colors",
                        isSelected
                          ? "bg-[#FF4D00] font-semibold text-[#0D0D0F]"
                          : "text-[#71717A] hover:bg-[#18181D] hover:text-[#F2F2F3]"
                      )}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={
                !isVideoReady || inputValue.trim().length === 0 || isFetching
              }
              className="h-7 shrink-0 rounded-sm px-2.5 font-mono text-[11px] font-semibold uppercase"
            >
              <span>{isFetching ? "..." : "GO"}</span>
            </Button>
          </form>
        </div>
      )}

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
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {!isVideoReady && (
            <div className="flex flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center">
              <p className="font-mono text-xs font-medium text-[#F2F2F3] uppercase">
                STATUS: {videoStatus}
              </p>
              <p className="max-w-xs text-xs text-[#71717A]">
                In-asset search activates once frame and transcript indexing
                completes.
              </p>
            </div>
          )}

          {isVideoReady && !submittedQuery && (
            <div className="flex flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center">
              <p className="font-mono text-[11px] tracking-wider text-[#F2F2F3] uppercase">
                READY FOR QUERY
              </p>
              <p className="max-w-xs text-xs text-[#71717A]">
                Press <kbd className="font-mono text-[#F2F2F3]">/</kbd> to focus
                and jump directly to matching frames or dialogue.
              </p>
            </div>
          )}

          {isVideoReady &&
            submittedQuery &&
            (isLoading || (isFetching && results.length === 0)) && (
              <div className="divide-y divide-[#242429]">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="flex items-start gap-3 px-3.5 py-2.5">
                    <Skeleton className="aspect-video w-28 shrink-0 rounded-sm bg-[#050507]" />
                    <div className="flex flex-1 flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Skeleton className="h-3.5 w-20" />
                        <Skeleton className="h-3 w-8" />
                      </div>
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  </div>
                ))}
              </div>
            )}

          {isVideoReady && submittedQuery && !isLoading && isError && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 p-6 text-center">
              <p className="text-xs font-medium text-[#F2F2F3]">
                Search failed
              </p>
              <p className="max-w-xs font-mono text-[11px] text-[#71717A]">
                {errorMessage ?? "Could not run search for this asset."}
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
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
                <SearchX className="size-4 text-[#71717A]" />
                <p className="text-xs font-medium text-[#F2F2F3]">
                  No hits for &ldquo;{submittedQuery}&rdquo;
                </p>
                <p className="font-mono text-[11px] text-[#71717A]">
                  Try another query or switch HYB / VIS / AUD above.
                </p>
              </div>
            )}

          {isVideoReady &&
            submittedQuery &&
            !isLoading &&
            !isError &&
            results.length > 0 && (
              <div className="flex flex-col">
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
