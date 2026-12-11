import { useCallback } from "react"
import { useSearchParams } from "react-router-dom"

import { SearchResultsGrid } from "@/components/library/SearchResultsGrid"
import { VideoGrid } from "@/components/library/VideoGrid"
import { useLibrarySearch, useVideos, type SearchMode } from "@/lib/api"

function parseSearchMode(raw: string | null): SearchMode {
  if (raw === "visual" || raw === "audio" || raw === "hybrid") {
    return raw
  }
  return "hybrid"
}

export function LibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const submittedQuery = (searchParams.get("q") ?? "").trim()
  const mode = parseSearchMode(searchParams.get("mode"))

  const videosQuery = useVideos()
  const searchQuery = useLibrarySearch({
    q: submittedQuery,
    mode,
    top_k: 12,
  })

  const handleClear = useCallback(() => {
    const next = new URLSearchParams(searchParams)
    next.delete("q")
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  return (
    <div className="flex flex-1 flex-col gap-6">
      {submittedQuery.length > 0 && (
        <SearchResultsGrid
          query={submittedQuery}
          mode={searchQuery.data?.mode ?? mode}
          results={searchQuery.data?.results ?? []}
          isLoading={searchQuery.isLoading}
          isError={searchQuery.isError}
          errorMessage={
            searchQuery.error instanceof Error ? searchQuery.error.message : undefined
          }
          onRetry={() => void searchQuery.refetch()}
          onClear={handleClear}
        />
      )}

      <VideoGrid
        videos={videosQuery.data ?? []}
        isLoading={videosQuery.isLoading}
        isError={videosQuery.isError}
        errorMessage={
          videosQuery.error instanceof Error ? videosQuery.error.message : undefined
        }
        onRetry={() => void videosQuery.refetch()}
      />
    </div>
  )
}
