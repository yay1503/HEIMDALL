import { AnimatePresence, motion } from "framer-motion"
import { UploadCloud } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import {
  isSupportedVideoFile,
  SUPPORTED_VIDEO_EXTENSIONS,
} from "@/components/upload/upload-context"

interface UploadDropzoneOverlayProps {
  onFileDropped: (file: File) => void
  onInvalidFile?: (filename: string) => void
}

function hasFilePayload(event: DragEvent): boolean {
  const types = event.dataTransfer?.types
  if (!types) return false
  return Array.from(types).includes("Files")
}

export function UploadDropzoneOverlay({
  onFileDropped,
  onInvalidFile,
}: UploadDropzoneOverlayProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const dragDepthRef = useRef(0)

  useEffect(() => {
    const handleDragEnter = (event: DragEvent) => {
      if (!hasFilePayload(event)) return
      event.preventDefault()
      dragDepthRef.current += 1
      setIsDraggingOver(true)
    }

    const handleDragOver = (event: DragEvent) => {
      if (!hasFilePayload(event)) return
      event.preventDefault()
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy"
      }
    }

    const handleDragLeave = (event: DragEvent) => {
      if (!hasFilePayload(event) && dragDepthRef.current === 0) return
      event.preventDefault()
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
      if (dragDepthRef.current === 0) {
        setIsDraggingOver(false)
      }
    }

    const handleDrop = (event: DragEvent) => {
      if (!hasFilePayload(event)) return
      event.preventDefault()
      dragDepthRef.current = 0
      setIsDraggingOver(false)

      const file = event.dataTransfer?.files?.[0]
      if (!file) return

      if (isSupportedVideoFile(file)) {
        onFileDropped(file)
      } else {
        onInvalidFile?.(file.name)
      }
    }

    const resetDrag = () => {
      dragDepthRef.current = 0
      setIsDraggingOver(false)
    }

    window.addEventListener("dragenter", handleDragEnter)
    window.addEventListener("dragover", handleDragOver)
    window.addEventListener("dragleave", handleDragLeave)
    window.addEventListener("drop", handleDrop)
    window.addEventListener("dragend", resetDrag)
    window.addEventListener("blur", resetDrag)

    return () => {
      window.removeEventListener("dragenter", handleDragEnter)
      window.removeEventListener("dragover", handleDragOver)
      window.removeEventListener("dragleave", handleDragLeave)
      window.removeEventListener("drop", handleDrop)
      window.removeEventListener("dragend", resetDrag)
      window.removeEventListener("blur", resetDrag)
    }
  }, [onFileDropped, onInvalidFile])

  return (
    <AnimatePresence>
      {isDraggingOver && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/85 p-6 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="te-inset flex w-full max-w-md flex-col items-center gap-4 rounded-sm border border-[#FF4D00] bg-[#18181D] p-10 text-center"
          >
            <div className="te-inset flex size-10 items-center justify-center rounded-sm border border-[#242429] bg-[#131317] text-[#FF4D00]">
              <UploadCloud className="size-5" />
            </div>

            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-[#F2F2F3]">
                Drop 35mm roll / asset to ingest
              </p>
              <p className="text-xs text-[#71717A]">
                Extracts keyframes, CLIP visual vectors, and Whisper transcript
                segments.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 font-mono text-[10px] text-[#71717A]">
              {SUPPORTED_VIDEO_EXTENSIONS.map((ext) => (
                <span
                  key={ext}
                  className="rounded-sm border border-[#242429] bg-[#131317] px-2 py-0.5 uppercase"
                >
                  {ext.replace(".", "")}
                </span>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
