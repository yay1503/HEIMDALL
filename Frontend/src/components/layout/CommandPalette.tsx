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

import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useUpload } from "@/components/upload/upload-context"
import { useVideos, type VideoSummary } from "@/lib/api"
import { formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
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
        className="glass-card overflow-hidden border-white/15 bg-[#0D0F16]/95 p-0 backdrop-blur-xl sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Heimdall Command Palette</DialogTitle>

        <Command loop className="flex flex-col">
          <div className="bifrost-ring flex items-center gap-2.5 border-b border-border bg-white/[0.02] px-3.5 py-2.5">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Jump to a video, run semantic search, or upload..."
              className="h-8 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <kbd className="hidden shrink-0 rounded border border-border bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-88 overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-xs text-muted-foreground">
              {videosQuery.isError
                ? "Backend offline — check API connection on port 8000."
                : "No matching commands or videos."}
            </Command.Empty>

            {trimmedQuery.length > 0 && (
              <Command.Group
                forceMount
                heading="Semantic Search"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase"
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
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-xs text-foreground aria-selected:bg-white/[0.07]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Sparkles className="size-3.5 shrink-0 text-[#06B6D4]" />
                    <span className="truncate">
                      Search library for &ldquo;{trimmedQuery}&rdquo;
                    </span>
                  </span>
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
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
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-xs text-foreground aria-selected:bg-white/[0.07]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Search className="size-3.5 shrink-0 text-[#8B5CF6]" />
                      <span className="truncate">
                        Search this video for &ldquo;{trimmedQuery}&rdquo;
                      </span>
                    </span>
                    <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                  </Command.Item>
                )}
              </Command.Group>
            )}

            <Command.Group
              heading="Actions"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase"
            >
              <Command.Item
                value="Upload video ingest"
                onSelect={() => runAndClose(openFilePicker)}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-xs text-foreground aria-selected:bg-white/[0.07]"
              >
                <span className="flex items-center gap-2.5">
                  <Upload className="size-3.5 text-muted-foreground" />
                  <span>Upload video</span>
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  MP4 / MOV / MKV / WEBM
                </span>
              </Command.Item>

              <Command.Item
                value="Go to Library home"
                onSelect={() => runAndClose(() => navigate("/"))}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-xs text-foreground aria-selected:bg-white/[0.07]"
              >
                <span className="flex items-center gap-2.5">
                  <Home className="size-3.5 text-muted-foreground" />
                  <span>Library Home</span>
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  /
                </span>
              </Command.Item>
            </Command.Group>

            {videos.length > 0 && (
              <>
                <Command.Separator className="my-1.5 h-px bg-border" />
                <Command.Group
                  heading="Videos"
                  className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase"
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
                          "flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-xs text-foreground",
                          isFailed
                            ? "cursor-not-allowed opacity-50"
                            : "cursor-pointer aria-selected:bg-white/[0.07]"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Film className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate">{video.filename}</span>
                        </span>

                        <span className="flex shrink-0 items-center gap-2">
                          <Badge
                            variant={isFailed ? "destructive" : "outline"}
                            className="font-mono text-[10px] uppercase"
                          >
                            {video.status}
                          </Badge>
                          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            {formatDuration(video.duration)}
                          </span>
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
