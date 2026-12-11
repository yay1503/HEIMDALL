import { AudioLines, Eye, Layers, Search, X } from "lucide-react"
import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { SearchMode } from "@/lib/api"
import { cn } from "@/lib/utils"

interface HeroSearchBarProps {
  inputValue: string
  onInputChange: (value: string) => void
  mode: SearchMode
  onModeChange: (mode: SearchMode) => void
  onSubmit: (query: string) => void
  onClear: () => void
  isSearching?: boolean
}

const MODE_OPTIONS: Array<{
  value: SearchMode
  label: string
  icon: typeof Layers
}> = [
  { value: "hybrid", label: "Hybrid", icon: Layers },
  { value: "visual", label: "Visual", icon: Eye },
  { value: "audio", label: "Audio", icon: AudioLines },
]

export function HeroSearchBar({
  inputValue,
  onInputChange,
  mode,
  onModeChange,
  onSubmit,
  onClear,
  isSearching = false,
}: HeroSearchBarProps) {
  const [isFocused, setIsFocused] = useState(false)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = inputValue.trim()
    if (!trimmed) return
    onSubmit(trimmed)
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 pt-2 pb-4">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <span className="font-mono text-[11px] font-medium tracking-[0.2em] text-muted-foreground uppercase">
          Multimodal Watchtower
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Search across every frame and spoken word
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="w-full">
        <div
          className={cn(
            "glass-card relative flex w-full items-center gap-2 rounded-2xl px-4 py-2.5 transition-colors",
            isFocused
              ? "bifrost-ring bg-white/[0.045]"
              : "hover:border-white/15"
          )}
        >
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            id="library-hero-search"
            type="text"
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="Describe a visual scene, object, or spoken phrase..."
            aria-label="Search across video library"
            className="h-9 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />

          {inputValue.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onClear}
              aria-label="Clear search query"
              className="text-muted-foreground hover:text-foreground"
            >
              <X />
            </Button>
          )}

          <Button
            type="submit"
            size="sm"
            disabled={inputValue.trim().length === 0 || isSearching}
            className="shrink-0 px-3.5 text-xs font-medium"
          >
            <span>{isSearching ? "Searching" : "Search"}</span>
          </Button>
        </div>
      </form>

      <Tabs
        value={mode}
        onValueChange={(value) => onModeChange(value as SearchMode)}
      >
        <TabsList className="glass-card h-9 gap-1 rounded-xl p-1">
          {MODE_OPTIONS.map((option) => {
            const Icon = option.icon
            return (
              <TabsTrigger
                key={option.value}
                value={option.value}
                className={cn(
                  "rounded-lg px-3 text-xs font-medium text-muted-foreground transition-all",
                  "data-active:bifrost-ring data-active:bg-white/[0.06] data-active:text-foreground data-active:shadow-none"
                )}
              >
                <Icon data-icon="inline-start" />
                <span>{option.label}</span>
              </TabsTrigger>
            )
          })}
        </TabsList>
      </Tabs>
    </div>
  )
}
