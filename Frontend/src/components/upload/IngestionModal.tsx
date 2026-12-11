import { useQueryClient } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { AlertCircle, ArrowUpRight, Check, Film } from "lucide-react"
import { useEffect, useMemo, useRef } from "react"
import { useNavigate } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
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
    description: "Video uploaded and scheduled for worker processing",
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
    ? "Uploading file to Watchtower..."
    : (statusData?.progress ?? "Queued")
  const isReady = status === "ready"
  const isFailed = Boolean(uploadError) || status === "failed"
  const errorMessage =
    uploadError ?? statusData?.error_message ?? (status === "failed" ? progressText : null)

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

  // Progress fill ratio along the vertical connector (0..100%)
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
      <DialogContent className="glass-card border-white/12 bg-[#0D0F16]/95 backdrop-blur-xl sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-md border border-border bg-white/[0.04] text-muted-foreground">
              <Film className="size-3.5" />
            </div>
            <DialogTitle className="truncate pr-6 text-sm font-semibold text-foreground">
              {filename ?? "Video Ingestion"}
            </DialogTitle>
          </div>
          <DialogDescription className="flex items-center gap-2 pt-0.5 font-mono text-[11px]">
            <Badge
              variant={isFailed ? "destructive" : "outline"}
              className="font-mono text-[10px] uppercase"
            >
              {isFailed ? "failed" : status}
            </Badge>
            <span className="truncate text-muted-foreground">{progressText}</span>
          </DialogDescription>
        </DialogHeader>

        {errorMessage ? (
          <div className="flex items-start gap-3 rounded-xl border border-destructive/35 bg-destructive/10 p-3.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div className="flex flex-col gap-1">
              <p className="text-xs font-medium text-foreground">
                Ingestion failed
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {errorMessage}
              </p>
            </div>
          </div>
        ) : (
          <div className="relative flex flex-col gap-5 py-2 pl-1">
            {/* Vertical background rail + animated gradient line */}
            <div
              aria-hidden="true"
              className="absolute top-5 bottom-5 left-[15px] w-px bg-white/10"
            >
              <motion.div
                initial={{ height: "0%" }}
                animate={{ height: `${lineFillPct}%` }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="w-full origin-top"
                style={{
                  background:
                    "linear-gradient(180deg, #8B5CF6 0%, #06B6D4 55%, #F59E0B 100%)",
                }}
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
                      "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] transition-colors",
                      isCompleted &&
                        "border-[#06B6D4]/50 bg-[#0D0F16] text-[#67E8F9]",
                      isCurrent &&
                        "bifrost-ring border-transparent bg-[#0D0F16] text-foreground",
                      !isCompleted &&
                        !isCurrent &&
                        "border-white/12 bg-[#0D0F16] text-muted-foreground"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="size-3.5" />
                    ) : isCurrent ? (
                      <motion.span
                        animate={{ scale: [1, 1.35, 1], opacity: [0.75, 1, 0.75] }}
                        transition={{
                          duration: 1.5,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="size-2 rounded-full bg-[#06B6D4]"
                      />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
                    <p
                      className={cn(
                        "text-xs font-medium transition-colors",
                        isCompleted || isCurrent
                          ? "text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {stage.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {isCurrent ? progressText : stage.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <DialogFooter className="border-white/10 bg-white/[0.02]">
          <Button
            type="button"
            variant="ghost"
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
              className="bifrost-ring bg-white/[0.08] text-foreground hover:bg-white/[0.12]"
            >
              <span>Watch &amp; Search</span>
              <ArrowUpRight data-icon="inline-end" />
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
