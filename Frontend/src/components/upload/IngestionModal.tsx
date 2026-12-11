import { useQueryClient } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { AlertCircle, ArrowUpRight, Check, Film } from "lucide-react"
import { useEffect, useMemo, useRef } from "react"
import { useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { queryKeys, useVideoStatus, type VideoStatus } from "@/lib/api"
import { cleanVideoTitle } from "@/lib/format"
import { cn } from "@/lib/utils"

interface IngestionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  videoId: string | null
  filename: string | null
  isUploading: boolean
  uploadError: string | null
}

const STAGES = [
  {
    title: "Queued",
    description: "Asset uploaded and scheduled for worker processing",
  },
  {
    title: "Extracting keyframes & audio",
    description: "Sampling visual frames and isolating audio track",
  },
  {
    title: "Encoding frames",
    description: "Generating visual embeddings in Watchtower index",
  },
  {
    title: "Transcribing & embedding → Ready",
    description: "Running Whisper transcription and vector alignment",
  },
] as const

function resolveStepIndex(
  status: VideoStatus | undefined,
  progress: string | undefined
): number {
  const normalized = (progress ?? "").toLowerCase()

  if (status === "ready" || normalized === "ready") {
    return STAGES.length
  }
  if (normalized.includes("transcrib") || normalized.includes("embedding audio")) {
    return 3
  }
  if (normalized.includes("encoding")) {
    return 2
  }
  if (normalized.includes("extract") || normalized.includes("keyframe")) {
    return 1
  }
  if (status === "processing") {
    return 1
  }
  return 0
}

export function IngestionModal({
  open,
  onOpenChange,
  videoId,
  filename,
  isUploading,
  uploadError,
}: IngestionModalProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const invalidatedReadyForRef = useRef<string | null>(null)

  const statusQuery = useVideoStatus(videoId, open && Boolean(videoId))
  const statusData = statusQuery.data

  const status: VideoStatus = isUploading
    ? "pending"
    : (statusData?.status ?? "pending")
  const progressText = isUploading
    ? "Uploading file to contact sheet..."
    : (statusData?.progress ?? "Queued")
  const isReady = status === "ready"
  const isFailed = Boolean(uploadError) || status === "failed"
  const errorMessage =
    uploadError ??
    statusData?.error_message ??
    (status === "failed" ? progressText : null)

  useEffect(() => {
    if (isReady && videoId && invalidatedReadyForRef.current !== videoId) {
      invalidatedReadyForRef.current = videoId
      void queryClient.invalidateQueries({ queryKey: queryKeys.videos })
    }
  }, [isReady, videoId, queryClient])

  const activeStep = useMemo(() => {
    if (isUploading) return 0
    return resolveStepIndex(status, progressText)
  }, [isUploading, status, progressText])

  const lineFillPct = isReady
    ? 100
    : Math.min(Math.max((activeStep / (STAGES.length - 1)) * 100, 0), 100)

  const handleOpenWatch = () => {
    if (!videoId) return
    onOpenChange(false)
    navigate(`/watch/${encodeURIComponent(videoId)}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-sm border border-[#242429] bg-[#18181D] sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="te-inset flex size-7 items-center justify-center rounded-sm border border-[#242429] bg-[#131317] text-[#71717A]">
              <Film className="size-3.5" />
            </div>
            <DialogTitle className="truncate pr-6 text-xs font-semibold text-[#F2F2F3]">
              {filename ? cleanVideoTitle(filename) : "Asset Ingestion"}
            </DialogTitle>
          </div>
          <DialogDescription className="flex items-center gap-2 pt-0.5 font-sans text-xs">
            <span
              className={cn(
                "rounded-sm border border-[#242429] bg-[#131317] px-1.5 py-0.5 text-[11px] font-medium capitalize",
                isFailed
                  ? "text-red-400"
                  : isReady
                    ? "text-emerald-400"
                    : "text-[#FF4D00]"
              )}
            >
              {isFailed ? "Failed" : status}
            </span>
            <span className="truncate text-[#71717A]">{progressText}</span>
          </DialogDescription>
        </DialogHeader>

        {errorMessage ? (
          <div className="flex items-start gap-2.5 rounded-sm border border-red-500/35 bg-red-500/10 p-3">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-400" />
            <div className="flex flex-col gap-1">
              <p className="text-xs font-medium text-[#F2F2F3]">
                Ingestion failed
              </p>
              <p className="font-mono text-[11px] leading-relaxed text-[#A1A1AA]">
                {errorMessage}
              </p>
            </div>
          </div>
        ) : (
          <div className="relative flex flex-col gap-5 py-2 pl-1">
            <div
              aria-hidden="true"
              className="absolute top-5 bottom-5 left-[15px] w-px bg-[#242429]"
            >
              <motion.div
                initial={{ height: "0%" }}
                animate={{ height: `${lineFillPct}%` }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="w-full origin-top bg-[#FF4D00]"
              />
            </div>

            {STAGES.map((stage, idx) => {
              const isCompleted = isReady || idx < activeStep
              const isCurrent = !isReady && idx === activeStep

              return (
                <div
                  key={stage.title}
                  className="relative flex items-start gap-3.5"
                >
                  <div
                    className={cn(
                      "te-inset relative z-10 flex size-6 shrink-0 items-center justify-center rounded-sm border font-mono text-[11px] tabular-nums transition-colors",
                      isCompleted &&
                        "border-emerald-500/50 bg-[#131317] text-emerald-400",
                      isCurrent &&
                        "border-[#FF4D00] bg-[#131317] text-[#FF4D00]",
                      !isCompleted &&
                        !isCurrent &&
                        "border-[#242429] bg-[#131317] text-[#71717A]"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="size-3.5" />
                    ) : isCurrent ? (
                      <span className="size-1.5 animate-pulse bg-[#FF4D00]" />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
                    <p
                      className={cn(
                        "text-xs font-medium",
                        isCompleted || isCurrent
                          ? "text-[#F2F2F3]"
                          : "text-[#71717A]"
                      )}
                    >
                      {stage.title}
                    </p>
                    <p className="font-sans text-[11px] text-[#71717A]">
                      {isCurrent ? progressText : stage.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <DialogFooter className="border-[#242429] bg-[#131317]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            {isReady ? "Close" : "Run in background"}
          </Button>

          {isReady && videoId && (
            <Button
              type="button"
              size="sm"
              onClick={handleOpenWatch}
              className="font-sans text-xs font-medium"
            >
              <span>Open player</span>
              <ArrowUpRight data-icon="inline-end" />
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
