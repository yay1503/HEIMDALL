import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"

import { HeroSearchBar } from "@/components/library/HeroSearchBar"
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

  const [inputValue, setInputValue] = useState(submittedQuery)

  useEffect(() => {
    if (searchParams.get("focus") === "search") {
      const heroInput = document.getElementById("library-hero-search") as HTMLInputElement | null
      heroInput?.focus()
      const next = new URLSearchParams(searchParams)
      next.delete("focus")
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const videosQuery = useVideos()
  const searchQuery = useLibrarySearch({
    q: submittedQuery,
    mode,
    top_k: 12,
  })

  const handleSubmit = (query: string) => {
    const next = new URLSearchParams(searchParams)
    next.set("q", query)
    next.set("mode", mode)
    setSearchParams(next)
  }

  const handleModeChange = (nextMode: SearchMode) => {
    const next = new URLSearchParams(searchParams)
    next.set("mode", nextMode)
    if (submittedQuery) {
      next.set("q", submittedQuery)
    }
    setSearchParams(next, { replace: true })
  }

  const handleClear = () => {
    setInputValue("")
    const next = new URLSearchParams(searchParams)
    next.delete("q")
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="flex flex-1 flex-col gap-10">
      <HeroSearchBar
        inputValue={inputValue}
        onInputChange={setInputValue}
        mode={mode}
        onModeChange={handleModeChange}
        onSubmit={handleSubmit}
        onClear={handleClear}
        isSearching={searchQuery.isFetching}
      />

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
