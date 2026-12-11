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
    <section aria-label="Video library" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-medium text-foreground">Library</h2>
          {!isLoading && !isError && (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {videos.length} {videos.length === 1 ? "video" : "videos"}
            </span>
          )}
        </div>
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
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="glass-card flex flex-col items-center justify-center gap-3 rounded-xl p-8 text-center">
          <p className="text-sm font-medium text-foreground">
            Could not load video library
          </p>
          <p className="max-w-md text-xs text-muted-foreground">
            {errorMessage ??
              "Verify that the Heimdall backend is running on port 8000."}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}

      {!isLoading && !isError && videos.length === 0 && (
        <div className="glass-card flex flex-col items-center justify-center gap-3 rounded-xl p-10 text-center">
          <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-white/4 text-muted-foreground">
            <Film className="size-5" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-foreground">
              No videos indexed yet
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              Upload a video from the top bar to begin extracting frames and
              transcripts.
            </p>
          </div>
        </div>
      )}

      {!isLoading && !isError && videos.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
