/**
 * Formats seconds into MM:SS (or H:MM:SS for durations >= 1 hour).
 */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) {
    return "--:--"
  }
  const total = Math.floor(seconds)
  const hrs = Math.floor(total / 3600)
  const mins = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const pad = (n: number) => String(n).padStart(2, "0")

  if (hrs > 0) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`
  }
  return `${pad(mins)}:${pad(secs)}`
}

export function formatScore(score: number): string {
  if (!Number.isFinite(score)) return "0.0000"
  return score.toFixed(4)
}

export function stripVideoExtension(filename: string): string {
  return filename.replace(/\.(mp4|mkv|mov|webm|avi|m4v)$/i, "")
}

export function cleanVideoTitle(filename: string): string {
  const withoutExt = stripVideoExtension(filename)
  const cleaned = withoutExt
    .replace(
      /^(?:vidssave\.com|y2mate\.com|savefrom\.net|ssyoutube\.com)[\s._-]*/i,
      ""
    )
    .replace(/_/g, " ")
    .replace(/(?:\s*[\[(]?\b(?:2160p|1080p|720p|480p|360p|4k|8k)\b[\])]?)+/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[\s._\-–—|]+$/g, "")
    .replace(/^[\s._\-–—|]+/g, "")
    .trim()
  return cleaned || withoutExt || filename
}
