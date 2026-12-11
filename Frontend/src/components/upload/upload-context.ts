import { createContext, useContext } from "react"

export const SUPPORTED_VIDEO_EXTENSIONS = [".mp4", ".mov", ".mkv", ".webm"] as const

export function isSupportedVideoFile(file: File): boolean {
  const lower = file.name.toLowerCase()
  return (
    SUPPORTED_VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext)) ||
    file.type.startsWith("video/")
  )
}

export interface UploadContextValue {
  openFilePicker: () => void
  openVideoStatus: (videoId: string, filename: string) => void
}

export const UploadContext = createContext<UploadContextValue | null>(null)

export function useUpload(): UploadContextValue {
  const ctx = useContext(UploadContext)
  if (!ctx) {
    throw new Error("useUpload must be used within an UploadProvider")
  }
  return ctx
}
