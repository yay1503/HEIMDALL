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
  { value: "hybrid", label: "HYB" },
  { value: "visual", label: "VIS" },
  { value: "audio", label: "AUD" },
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
    <div className="flex min-h-screen flex-col bg-[#0A0B0E] text-[#E5E7EB]">
      <header className="sticky top-0 z-40 h-12 shrink-0 border-b border-[#1C1F26] bg-[#0A0B0E]">
        <div className="flex h-full w-full items-center justify-between gap-4 px-4">
          <Link
            to="/"
            className="inline-flex shrink-0 items-center gap-2 rounded-sm px-1 py-1 outline-none focus-visible:ring-1 focus-visible:ring-[#F59E0B]"
          >
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-[#F59E0B]"
            />
            <span className="font-mono text-xs font-semibold tracking-[0.18em] text-[#E5E7EB] uppercase">
              HEIMDALL
            </span>
          </Link>

          <form
            onSubmit={handleGlobalSubmit}
            className="flex w-full max-w-xl items-center rounded-sm border border-[#1C1F26] bg-[#111318] transition-colors focus-within:border-[#F59E0B]"
          >
            <Search className="ml-2.5 size-3.5 shrink-0 text-[#6B7280]" />
            <input
              id="global-search-input"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search frames, audio, or timecodes..."
              aria-label="Global semantic search"
              className="h-7 w-full bg-transparent px-2 text-xs text-[#E5E7EB] placeholder:text-[#6B7280] focus:outline-none"
            />

            {searchInput.length > 0 && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear global search"
                className="mr-1 inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-[#6B7280] hover:text-[#E5E7EB]"
              >
                <X className="size-3" />
              </button>
            )}

            <div
              role="group"
              aria-label="Global search modality"
              className="flex shrink-0 items-center border-l border-[#1C1F26] px-1"
            >
              {COMPACT_MODES.map((item) => {
                const isActive = mode === item.value
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => handleModeSelect(item.value)}
                    className={cn(
                      "rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-medium transition-colors",
                      isActive
                        ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                        : "text-[#6B7280] hover:text-[#E5E7EB]"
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
              className="mr-1 ml-0.5 hidden shrink-0 items-center rounded-sm border border-[#1C1F26] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#6B7280] transition-colors hover:border-[#2C313C] hover:text-[#E5E7EB] sm:inline-flex"
            >
              ⌘K
            </button>
          </form>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openFilePicker}
            className="h-7 shrink-0 rounded-sm border-[#1C1F26] bg-[#111318] px-2.5 text-xs font-medium text-[#E5E7EB] hover:border-[#F59E0B]/60 hover:bg-[#161922]"
          >
            <Upload data-icon="inline-start" />
            <span>Upload</span>
          </Button>
        </div>
      </header>

      <main
        className={
          isWatchRoute
            ? "flex h-[calc(100vh-48px)] w-full flex-col overflow-y-auto lg:overflow-hidden"
            : "mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-5 sm:px-6"
        }
      >
        <Outlet />
      </main>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  )
}
