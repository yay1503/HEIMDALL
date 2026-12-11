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
import { cleanVideoTitle } from "@/lib/format"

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
        className="rounded-sm border border-[#242429] bg-[#18181D] sm:max-w-md"
      >
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="te-inset flex size-7 shrink-0 items-center justify-center rounded-sm border border-red-500/35 bg-red-500/10 text-red-400">
              <AlertTriangle className="size-3.5" />
            </div>
            <DialogTitle className="text-sm font-semibold text-[#F2F2F3]">
              Delete asset permanently?
            </DialogTitle>
          </div>
          <DialogDescription className="pt-1 text-xs leading-relaxed text-[#71717A]">
            <span className="font-medium text-[#F2F2F3]">
              {video ? cleanVideoTitle(video.filename) : ""}
            </span>{" "}
            and all of its frame embeddings, transcript embeddings, and
            thumbnails will be permanently removed.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="rounded-sm border border-red-500/35 bg-red-500/10 px-3 py-2 font-sans text-xs text-red-400">
            {errorMessage}
          </div>
        )}

        <DialogFooter className="border-[#242429] bg-[#131317]">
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
            className="border border-red-500/50 bg-red-600 font-sans text-xs font-medium text-white hover:bg-red-500"
          >
            <Trash2 data-icon="inline-start" />
            <span>{deleteMutation.isPending ? "Deleting..." : "Delete video"}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
