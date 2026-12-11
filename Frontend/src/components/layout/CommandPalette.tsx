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
import { formatDuration, stripVideoExtension } from "@/lib/format"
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
        "size-1.5 shrink-0 rounded-full",
        status === "ready" && "bg-emerald-500",
        (status === "processing" || status === "pending") &&
          "animate-pulse bg-[#F59E0B]",
        status === "failed" && "bg-red-500",
        status !== "ready" &&
          status !== "processing" &&
          status !== "pending" &&
          status !== "failed" &&
          "bg-[#6B7280]"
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
        className="overflow-hidden rounded-sm border border-[#1C1F26] bg-[#111318] p-0 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Heimdall Command Palette</DialogTitle>

        <Command loop className="flex flex-col">
          <div className="flex items-center gap-2.5 border-b border-[#1C1F26] bg-[#0A0B0E] px-3 py-2 focus-within:border-b-[#F59E0B]">
            <Search className="size-3.5 shrink-0 text-[#6B7280]" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Jump to asset, search index, or ingest..."
              className="h-7 w-full bg-transparent text-xs text-[#E5E7EB] placeholder:text-[#6B7280] focus:outline-none"
            />
            <kbd className="hidden shrink-0 rounded-sm border border-[#1C1F26] bg-[#111318] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#6B7280] sm:inline-block">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-84 overflow-y-auto p-1.5">
            <Command.Empty className="py-8 text-center font-mono text-xs text-[#6B7280]">
              {videosQuery.isError
                ? "API OFFLINE — CHECK BACKEND ON PORT 8000"
                : "NO MATCHING ASSETS OR COMMANDS"}
            </Command.Empty>

            {trimmedQuery.length > 0 && (
              <Command.Group
                forceMount
                heading="SEARCH"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#6B7280]"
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
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-xs text-[#E5E7EB] aria-selected:bg-[#1C1F26]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Sparkles className="size-3.5 shrink-0 text-[#F59E0B]" />
                    <span className="truncate">
                      Search Media Bin for &ldquo;{trimmedQuery}&rdquo;
                    </span>
                  </span>
                  <ArrowRight className="size-3.5 shrink-0 text-[#6B7280]" />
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
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-xs text-[#E5E7EB] aria-selected:bg-[#1C1F26]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Search className="size-3.5 shrink-0 text-[#22D3EE]" />
                      <span className="truncate">
                        Search active monitor for &ldquo;{trimmedQuery}&rdquo;
                      </span>
                    </span>
                    <ArrowRight className="size-3.5 shrink-0 text-[#6B7280]" />
                  </Command.Item>
                )}
              </Command.Group>
            )}

            <Command.Group
              heading="COMMANDS"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#6B7280]"
            >
              <Command.Item
                value="Upload ingest media asset"
                onSelect={() => runAndClose(openFilePicker)}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-xs text-[#E5E7EB] aria-selected:bg-[#1C1F26]"
              >
                <span className="flex items-center gap-2">
                  <Upload className="size-3.5 text-[#6B7280]" />
                  <span>Ingest video asset</span>
                </span>
                <span className="font-mono text-[10px] text-[#6B7280]">
                  MP4 / MOV / MKV / WEBM
                </span>
              </Command.Item>

              <Command.Item
                value="Media Bin Library home"
                onSelect={() => runAndClose(() => navigate("/"))}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-xs text-[#E5E7EB] aria-selected:bg-[#1C1F26]"
              >
                <span className="flex items-center gap-2">
                  <Home className="size-3.5 text-[#6B7280]" />
                  <span>Media Bin</span>
                </span>
                <span className="font-mono text-[10px] text-[#6B7280]">/</span>
              </Command.Item>
            </Command.Group>

            {videos.length > 0 && (
              <>
                <Command.Separator className="my-1 h-px bg-[#1C1F26]" />
                <Command.Group
                  heading="ASSETS"
                  className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#6B7280]"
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
                          "flex items-center justify-between gap-3 rounded-sm px-2.5 py-1.5 text-xs text-[#E5E7EB]",
                          isFailed
                            ? "cursor-not-allowed opacity-45"
                            : "cursor-pointer aria-selected:bg-[#1C1F26]"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <StatusLed status={video.status} />
                          <Film className="size-3.5 shrink-0 text-[#6B7280]" />
                          <span className="truncate">
                            {stripVideoExtension(video.filename)}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums text-[#6B7280]">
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
