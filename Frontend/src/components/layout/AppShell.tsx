import { Search, Upload, X } from "lucide-react"
import { useEffect, useState, type FormEvent } from "react"
import {
  Link,
  Outlet,
  useLocation,
  useMatch,
  useNavigate,
  useSearchParams,
} from "react-router-dom"

import { CommandPalette } from "@/components/layout/CommandPalette"
import { Button } from "@/components/ui/button"
import { useUpload } from "@/components/upload/upload-context"
import type { SearchMode } from "@/lib/api"
import { cn } from "@/lib/utils"

function parseSearchMode(raw: string | null): SearchMode {
  if (raw === "visual" || raw === "audio" || raw === "hybrid") {
    return raw
  }
  return "hybrid"
}

const COMPACT_MODES: Array<{ value: SearchMode; label: string }> = [
  { value: "hybrid", label: "Hybrid" },
  { value: "visual", label: "Visual" },
  { value: "audio", label: "Audio" },
]

export function AppShell() {
  const navigate = useNavigate()
  const location = useLocation()
  const isWatchRoute = Boolean(useMatch("/watch/:videoId"))
  const [searchParams, setSearchParams] = useSearchParams()
  const { openFilePicker } = useUpload()

  const isLibrary = location.pathname === "/"
  const urlQuery = isLibrary ? (searchParams.get("q") ?? "").trim() : ""
  const urlMode = isLibrary
    ? parseSearchMode(searchParams.get("mode"))
    : "hybrid"

  const [commandOpen, setCommandOpen] = useState(false)
  const [searchInput, setSearchInput] = useState(urlQuery)
  const [mode, setMode] = useState<SearchMode>(urlMode)

  const [prevSync, setPrevSync] = useState({ urlQuery, urlMode, isLibrary })
  if (
    prevSync.urlQuery !== urlQuery ||
    prevSync.urlMode !== urlMode ||
    prevSync.isLibrary !== isLibrary
  ) {
    setPrevSync({ urlQuery, urlMode, isLibrary })
    if (isLibrary) {
      setSearchInput(urlQuery)
      setMode(urlMode)
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setCommandOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const handleGlobalSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = searchInput.trim()
    if (!trimmed) {
      if (isLibrary && urlQuery) {
        const next = new URLSearchParams(searchParams)
        next.delete("q")
        setSearchParams(next, { replace: true })
      }
      return
    }

    if (isLibrary) {
      const next = new URLSearchParams(searchParams)
      next.set("q", trimmed)
      next.set("mode", mode)
      setSearchParams(next)
    } else {
      navigate(`/?q=${encodeURIComponent(trimmed)}&mode=${mode}`)
    }
  }

  const handleModeSelect = (nextMode: SearchMode) => {
    setMode(nextMode)
    if (isLibrary) {
      const next = new URLSearchParams(searchParams)
      next.set("mode", nextMode)
      if (urlQuery) {
        next.set("q", urlQuery)
      }
      setSearchParams(next, { replace: true })
    }
  }

  const handleClearSearch = () => {
    setSearchInput("")
    if (isLibrary && urlQuery) {
      const next = new URLSearchParams(searchParams)
      next.delete("q")
      setSearchParams(next, { replace: true })
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#0D0D0F] text-[#F2F2F3]">
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-full w-full opacity-[0.03]"
      >
        <filter id="heimdall-film-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#heimdall-film-grain)" />
      </svg>

      <header className="sticky top-0 z-40 h-[52px] shrink-0 border-b border-[#242429] bg-[#0D0D0F]/90 backdrop-blur-md">
        <div className="flex h-full w-full items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex shrink-0 items-center gap-2 rounded-sm px-1 py-1 outline-none focus-visible:ring-1 focus-visible:ring-[#FF4D00]"
          >
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 bg-[#FF4D00]"
            />
            <span className="font-sans text-[15px] font-semibold tracking-tight text-[#F2F2F3]">
              Heimdall
            </span>
          </Link>

          <form
            onSubmit={handleGlobalSubmit}
            className="te-inset flex w-full max-w-xl items-center rounded-sm border border-[#242429] bg-[#131317] transition-colors focus-within:border-[#FF4D00]"
          >
            <Search className="ml-2.5 size-3.5 shrink-0 text-[#71717A]" />
            <input
              id="global-search-input"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search videos, scenes, or spoken lines..."
              aria-label="Global semantic search"
              className="h-8 w-full bg-transparent px-2.5 text-xs text-[#F2F2F3] placeholder:text-[#71717A] focus:outline-none"
            />

            {searchInput.length > 0 && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear global search"
                className="mr-1 inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-[#71717A] hover:text-[#F2F2F3]"
              >
                <X className="size-3" />
              </button>
            )}

            <div
              role="group"
              aria-label="Global search modality"
              className="flex shrink-0 items-center gap-0.5 border-l border-[#242429] px-1"
            >
              {COMPACT_MODES.map((item) => {
                const isActive = mode === item.value
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => handleModeSelect(item.value)}
                    className={cn(
                      "rounded-sm px-2 py-0.5 font-sans text-[11px] font-medium transition-colors",
                      isActive
                        ? "bg-[#FF4D00] text-[#0D0D0F]"
                        : "text-[#71717A] hover:bg-[#18181D] hover:text-[#F2F2F3]"
                    )}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open command palette"
              className="te-inset mr-1 ml-0.5 hidden shrink-0 items-center rounded-sm border border-[#242429] bg-[#18181D] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[#71717A] transition-colors hover:border-[#FF4D00] hover:text-[#F2F2F3] sm:inline-flex"
            >
              ⌘K
            </button>
          </form>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openFilePicker}
            className="te-inset h-8 shrink-0 rounded-sm border-[#242429] bg-[#18181D] px-3 font-sans text-xs font-medium text-[#F2F2F3] hover:border-[#FF4D00] hover:bg-[#18181D]"
          >
            <Upload data-icon="inline-start" />
            <span>Upload</span>
          </Button>
        </div>
      </header>

      <main
        className={
          isWatchRoute
            ? "flex h-[calc(100vh-52px)] w-full flex-col overflow-y-auto lg:overflow-hidden"
            : "mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-6 sm:px-6"
        }
      >
        <Outlet />
      </main>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  )
}
