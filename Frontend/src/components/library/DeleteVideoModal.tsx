import { AlertTriangle, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useDeleteVideo, type VideoSummary } from "@/lib/api"

interface DeleteVideoModalProps {
  video: VideoSummary | null
  onClose: () => void
}

export function DeleteVideoModal({ video, onClose }: DeleteVideoModalProps) {
  const deleteMutation = useDeleteVideo()

  const handleOpenChange = (open: boolean) => {
    if (!open && !deleteMutation.isPending) {
      deleteMutation.reset()
      onClose()
    }
  }

  const handleConfirmDelete = () => {
    if (!video || deleteMutation.isPending) return
    deleteMutation.mutate(video.id, {
      onSuccess: () => {
        deleteMutation.reset()
        onClose()
      },
    })
  }

  const errorMessage =
    deleteMutation.error instanceof Error ? deleteMutation.error.message : null

  return (
    <Dialog open={Boolean(video)} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={!deleteMutation.isPending}
        className="rounded-sm border border-[#1C1F26] bg-[#111318] sm:max-w-md"
      >
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-sm border border-red-500/30 bg-red-500/10 text-red-400">
              <AlertTriangle className="size-3.5" />
            </div>
            <DialogTitle className="text-sm font-semibold text-[#E5E7EB]">
              Delete asset permanently?
            </DialogTitle>
          </div>
          <DialogDescription className="pt-1 text-xs leading-relaxed text-[#6B7280]">
            <span className="font-medium text-[#E5E7EB]">
              {video?.filename}
            </span>{" "}
            and all of its frame embeddings, transcript embeddings, and
            thumbnails will be permanently removed.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="rounded-sm border border-red-500/35 bg-red-500/10 px-3 py-2 font-mono text-[11px] text-red-400">
            {errorMessage}
          </div>
        )}

        <DialogFooter className="border-[#1C1F26] bg-[#0A0B0E]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={handleConfirmDelete}
            className="border border-red-500/50 bg-red-600 text-white hover:bg-red-500"
          >
            <Trash2 data-icon="inline-start" />
            <span>{deleteMutation.isPending ? "Deleting..." : "Delete Asset"}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
