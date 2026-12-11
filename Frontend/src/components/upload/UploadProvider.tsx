import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react"

import { IngestionModal } from "@/components/upload/IngestionModal"
import { UploadDropzoneOverlay } from "@/components/upload/UploadDropzoneOverlay"
import {
  isSupportedVideoFile,
  UploadContext,
} from "@/components/upload/upload-context"
import { useUploadVideo } from "@/lib/api"

interface ActiveJobState {
  videoId: string | null
  filename: string | null
  uploadError: string | null
}

export function UploadProvider({ children }: { children: ReactNode }) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [activeJob, setActiveJob] = useState<ActiveJobState>({
    videoId: null,
    filename: null,
    uploadError: null,
  })

  const uploadMutation = useUploadVideo()

  const startUpload = useCallback(
    (file: File) => {
      if (!isSupportedVideoFile(file)) {
        setActiveJob({
          videoId: null,
          filename: file.name,
          uploadError:
            "Unsupported format. Please upload an .mp4, .mov, .mkv, or .webm file.",
        })
        setModalOpen(true)
        return
      }

      setActiveJob({
        videoId: null,
        filename: file.name,
        uploadError: null,
      })
      setModalOpen(true)

      uploadMutation.mutate(file, {
        onSuccess: (data) => {
          setActiveJob({
            videoId: data.video_id,
            filename: file.name,
            uploadError: null,
          })
        },
        onError: (err) => {
          setActiveJob({
            videoId: null,
            filename: file.name,
            uploadError:
              err instanceof Error ? err.message : "Failed to upload video.",
          })
        },
      })
    },
    [uploadMutation]
  )

  const handleInvalidFile = useCallback((filename: string) => {
    setActiveJob({
      videoId: null,
      filename,
      uploadError:
        "Unsupported file type. Please drop an .mp4, .mov, .mkv, or .webm video.",
    })
    setModalOpen(true)
  }, [])

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const openVideoStatus = useCallback((videoId: string, filename: string) => {
    setActiveJob({
      videoId,
      filename,
      uploadError: null,
    })
    setModalOpen(true)
  }, [])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    startUpload(file)
  }

  const contextValue = useMemo(
    () => ({
      openFilePicker,
      openVideoStatus,
    }),
    [openFilePicker, openVideoStatus]
  )

  return (
    <UploadContext.Provider value={contextValue}>
      {children}

      <input
        ref={fileInputRef}
        type="file"
        accept=".mp4,.mov,.mkv,.webm,video/*"
        onChange={handleFileChange}
        aria-hidden="true"
        tabIndex={-1}
        className="hidden"
      />

      <UploadDropzoneOverlay
        onFileDropped={startUpload}
        onInvalidFile={handleInvalidFile}
      />

      <IngestionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        videoId={activeJob.videoId}
        filename={activeJob.filename}
        isUploading={uploadMutation.isPending}
        uploadError={activeJob.uploadError}
      />
    </UploadContext.Provider>
  )
}
