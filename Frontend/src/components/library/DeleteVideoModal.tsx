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
        className="border border-white/10 bg-[#0A0B0F]/95 backdrop-blur-xl sm:max-w-md"
      >
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive">
              <AlertTriangle className="size-4" />
            </div>
            <DialogTitle className="text-sm font-semibold text-foreground">
              Delete video permanently?
            </DialogTitle>
          </div>
          <DialogDescription className="pt-1 text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">
              {video?.filename}
            </span>{" "}
            and all of its frame embeddings, transcript embeddings, and
            thumbnails will be permanently removed.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="rounded-lg border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <DialogFooter className="border-white/10 bg-white/[0.02]">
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
            className="border border-destructive/40 bg-destructive text-white hover:bg-destructive/90"
          >
            <Trash2 data-icon="inline-start" />
            <span>{deleteMutation.isPending ? "Deleting..." : "Delete Video"}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
