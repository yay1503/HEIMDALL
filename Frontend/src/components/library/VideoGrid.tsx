import { Film } from "lucide-react"
import { useState } from "react"

import { DeleteVideoModal } from "@/components/library/DeleteVideoModal"
import { VideoCard } from "@/components/library/VideoCard"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { VideoSummary } from "@/lib/api"

interface VideoGridProps {
  videos: VideoSummary[]
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  onRetry: () => void
}

export function VideoGrid({
  videos,
  isLoading,
  isError,
  errorMessage,
  onRetry,
}: VideoGridProps) {
  const [videoToDelete, setVideoToDelete] = useState<VideoSummary | null>(null)

  return (
    <section aria-label="Library" className="flex flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-[#242429] pb-2.5">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-sans text-sm font-medium text-[#F2F2F3]">
            Library
          </h2>
          {!isLoading && !isError && (
            <span className="font-sans text-xs tabular-nums text-[#71717A]">
              {videos.length} {videos.length === 1 ? "video" : "videos"}
            </span>
          )}
        </div>
      </div>

      {isLoading && (
        <div className="flex flex-col">
          {Array.from({ length: 3 }).map((_, rowIdx) => (
            <div
              key={rowIdx}
              className="grid grid-cols-1 gap-5 border-b border-[#242429] px-2 py-6 lg:grid-cols-[26fr_74fr] lg:items-start lg:gap-8"
            >
              <div className="flex flex-col gap-3">
                <Skeleton className="h-7 w-4/5" />
                <Skeleton className="h-3.5 w-40" />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
                {Array.from({ length: 6 }).map((_, cellIdx) => (
                  <div key={cellIdx} className="flex flex-col gap-1.5">
                    <Skeleton className="aspect-video w-full rounded-sm border border-[#242429] bg-[#050507]" />
                    <Skeleton className="h-3 w-10" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="mt-4 flex flex-col items-center justify-center gap-3 rounded-sm border border-[#242429] bg-[#131317] p-8 text-center">
          <p className="text-xs font-medium text-[#F2F2F3]">
            Could not load library
          </p>
          <p className="max-w-md text-xs text-[#71717A]">
            {errorMessage ??
              "Verify that the Heimdall backend is running on port 8000."}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}

      {!isLoading && !isError && videos.length === 0 && (
        <div className="mt-4 flex flex-col items-center justify-center gap-2.5 rounded-sm border border-[#242429] bg-[#131317] p-12 text-center">
          <Film className="size-5 text-[#71717A]" />
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium text-[#F2F2F3]">
              No videos yet
            </p>
            <p className="text-xs text-[#71717A]">
              Drop a video anywhere or click Upload to begin indexing.
            </p>
          </div>
        </div>
      )}

      {!isLoading && !isError && videos.length > 0 && (
        <div className="flex flex-col">
          {videos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              onRequestDelete={setVideoToDelete}
            />
          ))}
        </div>
      )}

      <DeleteVideoModal
        video={videoToDelete}
        onClose={() => setVideoToDelete(null)}
      />
    </section>
  )
}
