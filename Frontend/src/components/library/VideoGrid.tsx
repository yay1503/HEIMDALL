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
    <section aria-label="Media Bin" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 border-b border-[#1C1F26] pb-2.5">
        <div className="flex items-center gap-3">
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#E5E7EB] uppercase">
            MEDIA BIN
          </h2>
          {!isLoading && !isError && (
            <span className="font-mono text-[11px] tabular-nums text-[#6B7280] uppercase">
              {videos.length} {videos.length === 1 ? "ASSET" : "ASSETS"}
            </span>
          )}
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col overflow-hidden rounded-sm border border-[#1C1F26] bg-[#111318]"
            >
              <Skeleton className="aspect-video w-full rounded-none" />
              <div className="flex flex-col gap-1.5 px-3 py-2.5">
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-sm border border-[#1C1F26] bg-[#111318] p-8 text-center">
          <p className="text-xs font-medium text-[#E5E7EB]">
            Could not load Media Bin
          </p>
          <p className="max-w-md font-mono text-[11px] text-[#6B7280]">
            {errorMessage ??
              "Verify that the Heimdall backend is running on port 8000."}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}

      {!isLoading && !isError && videos.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-sm border border-[#1C1F26] bg-[#111318] p-12 text-center">
          <Film className="size-5 text-[#6B7280]" />
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium text-[#E5E7EB]">
              Media Bin is empty
            </p>
            <p className="font-mono text-[11px] text-[#6B7280]">
              Drop a video anywhere or click Upload to begin indexing.
            </p>
          </div>
        </div>
      )}

      {!isLoading && !isError && videos.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
