import { Search, Upload } from "lucide-react"
import { useCallback, useEffect } from "react"
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useUpload } from "@/components/upload/upload-context"

interface AppShellProps {
  onOpenSearch?: () => void
  onOpenUpload?: () => void
}

export function AppShell({ onOpenSearch, onOpenUpload }: AppShellProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { openFilePicker } = useUpload()

  const handleOpenUpload = onOpenUpload ?? openFilePicker

  const handleOpenSearch = useCallback(() => {
    if (onOpenSearch) {
      onOpenSearch()
      return
    }
    const targetInput = (document.getElementById("watch-search-input") ??
      document.getElementById("library-hero-search")) as HTMLInputElement | null
    if (targetInput) {
      targetInput.focus()
      targetInput.select()
      return
    }
    if (location.pathname !== "/") {
      navigate("/?focus=search")
    }
  }, [location.pathname, navigate, onOpenSearch])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        handleOpenSearch()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [handleOpenSearch])

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="group inline-flex items-center gap-2.5 rounded-md px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-bifrost-violet/70"
          >
            <span
              aria-hidden="true"
              className="bifrost-line h-4 w-1 rounded-full opacity-90 transition-opacity group-hover:opacity-100"
            />
            <span className="text-sm font-semibold tracking-[0.14em] text-foreground uppercase">
              Heimdall
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    onClick={handleOpenSearch}
                    className="glass-card inline-flex h-8 items-center gap-3 rounded-lg px-3 text-xs text-muted-foreground transition-colors hover:border-white/15 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bifrost-cyan/70"
                  />
                }
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="size-3.5 text-muted-foreground" />
                  <span className="hidden sm:inline">Search videos...</span>
                </span>
                <kbd className="inline-flex items-center rounded border border-border bg-white/5 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                  ⌘K
                </kbd>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <span>Quick semantic search</span>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleOpenUpload}
                    className="glass-card text-xs font-medium text-foreground hover:bg-white/6"
                  />
                }
              >
                <Upload data-icon="inline-start" />
                <span>Upload</span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <span>Ingest video into Watchtower</span>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}
