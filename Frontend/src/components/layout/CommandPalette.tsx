import { Command } from "cmdk"
import {
  ArrowRight,
  Film,
  Home,
  Search,
  Sparkles,
  Upload,
} from "lucide-react"
import { useState } from "react"
import { useMatch, useNavigate } from "react-router-dom"

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useUpload } from "@/components/upload/upload-context"
import { useVideos, type VideoSummary } from "@/lib/api"
import { cleanVideoTitle, formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function StatusLed({ status }: { status: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-1.5 shrink-0",
        status === "ready" && "bg-emerald-500",
        (status === "processing" || status === "pending") &&
          "animate-pulse bg-[#FF4D00]",
        status === "failed" && "bg-red-500",
        status !== "ready" &&
          status !== "processing" &&
          status !== "pending" &&
          status !== "failed" &&
          "bg-[#71717A]"
      )}
    />
  )
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate()
  const watchMatch = useMatch("/watch/:videoId")
  const currentVideoId = watchMatch?.params.videoId
  const { openFilePicker, openVideoStatus } = useUpload()

  const [query, setQuery] = useState("")
  const videosQuery = useVideos()
  const videos = videosQuery.data ?? []
  const trimmedQuery = query.trim()

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setQuery("")
    }
    onOpenChange(nextOpen)
  }

  const runAndClose = (action: () => void) => {
    handleOpenChange(false)
    action()
  }

  const handleSelectVideo = (video: VideoSummary) => {
    if (video.status === "ready") {
      runAndClose(() => navigate(`/watch/${encodeURIComponent(video.id)}`))
      return
    }
    if (video.status === "pending" || video.status === "processing") {
      runAndClose(() => openVideoStatus(video.id, video.filename))
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="overflow-hidden rounded-sm border border-[#242429] bg-[#18181D] p-0 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Heimdall Command Palette</DialogTitle>

        <Command loop className="flex flex-col">
          <div className="flex items-center gap-2.5 border-b border-[#242429] bg-[#131317] px-3 py-2 focus-within:border-b-[#FF4D00]">
            <Search className="size-3.5 shrink-0 text-[#71717A]" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Jump to a video, search library, or upload..."
              className="h-7 w-full bg-transparent text-xs text-[#F2F2F3] placeholder:text-[#71717A] focus:outline-none"
            />
            <kbd className="te-inset hidden shrink-0 rounded-sm border border-[#242429] bg-[#18181D] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[#71717A] sm:inline-block">
              Esc
            </kbd>
          </div>

          <Command.List className="max-h-84 overflow-y-auto p-1.5">
            <Command.Empty className="py-8 text-center text-xs text-[#71717A]">
              {videosQuery.isError
                ? "Backend offline — check API connection on port 8000."
                : "No matching videos or actions."}
            </Command.Empty>

            {trimmedQuery.length > 0 && (
              <Command.Group
                forceMount
                heading="Search"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:font-sans [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[#71717A]"
              >
                <Command.Item
                  forceMount
                  value={`__search_library_${trimmedQuery}`}
                  onSelect={() =>
                    runAndClose(() =>
                      navigate(
                        `/?q=${encodeURIComponent(trimmedQuery)}&mode=hybrid`
                      )
                    )
                  }
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-xs text-[#F2F2F3] aria-selected:bg-[#242429]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Sparkles className="size-3.5 shrink-0 text-[#FF4D00]" />
                    <span className="truncate">
                      Search Library for &ldquo;{trimmedQuery}&rdquo;
                    </span>
                  </span>
                  <ArrowRight className="size-3.5 shrink-0 text-[#71717A]" />
                </Command.Item>

                {currentVideoId && (
                  <Command.Item
                    forceMount
                    value={`__search_video_${trimmedQuery}`}
                    onSelect={() =>
                      runAndClose(() =>
                        navigate(
                          `/watch/${encodeURIComponent(
                            currentVideoId
                          )}?q=${encodeURIComponent(trimmedQuery)}`
                        )
                      )
                    }
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-xs text-[#F2F2F3] aria-selected:bg-[#242429]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Search className="size-3.5 shrink-0 text-[#F2F2F3]" />
                      <span className="truncate">
                        Search current video for &ldquo;{trimmedQuery}&rdquo;
                      </span>
                    </span>
                    <ArrowRight className="size-3.5 shrink-0 text-[#71717A]" />
                  </Command.Item>
                )}
              </Command.Group>
            )}

            <Command.Group
              heading="Actions"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:font-sans [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[#71717A]"
            >
              <Command.Item
                value="Upload video ingest"
                onSelect={() => runAndClose(openFilePicker)}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-xs text-[#F2F2F3] aria-selected:bg-[#242429]"
              >
                <span className="flex items-center gap-2">
                  <Upload className="size-3.5 text-[#71717A]" />
                  <span>Upload video</span>
                </span>
                <span className="text-[11px] text-[#71717A]">
                  mp4, mov, mkv, webm
                </span>
              </Command.Item>

              <Command.Item
                value="Library home"
                onSelect={() => runAndClose(() => navigate("/"))}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-xs text-[#F2F2F3] aria-selected:bg-[#242429]"
              >
                <span className="flex items-center gap-2">
                  <Home className="size-3.5 text-[#71717A]" />
                  <span>Library</span>
                </span>
                <span className="text-[11px] text-[#71717A]">/</span>
              </Command.Item>
            </Command.Group>

            {videos.length > 0 && (
              <>
                <Command.Separator className="my-1 h-px bg-[#242429]" />
                <Command.Group
                  heading="Library"
                  className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:font-sans [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[#71717A]"
                >
                  {videos.map((video) => {
                    const isFailed = video.status === "failed"
                    return (
                      <Command.Item
                        key={video.id}
                        value={`${video.filename} ${video.id}`}
                        disabled={isFailed}
                        onSelect={() => handleSelectVideo(video)}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-xs text-[#F2F2F3]",
                          isFailed
                            ? "cursor-not-allowed opacity-45"
                            : "cursor-pointer aria-selected:bg-[#242429]"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <StatusLed status={video.status} />
                          <Film className="size-3.5 shrink-0 text-[#71717A]" />
                          <span className="truncate">
                            {cleanVideoTitle(video.filename)}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums text-[#71717A]">
                          <span>{formatDuration(video.duration)}</span>
                        </span>
                      </Command.Item>
                    )
                  })}
                </Command.Group>
              </>
            )}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
