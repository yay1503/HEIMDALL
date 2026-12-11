import { ArrowLeft, Compass } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export function WatchPage() {
  const { videoId } = useParams<{ videoId: string }>()

  return (
    <section className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Watch &amp; Search
            </h1>
            <Badge variant="outline" className="bifrost-ring font-mono text-[11px] text-foreground">
              Both
            </Badge>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            videoId: {videoId ?? "unknown"}
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          render={<Link to="/" />}
          nativeButton={false}
        >
          <ArrowLeft data-icon="inline-start" />
          <span>Back to Library</span>
        </Button>
      </div>

      <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-xl p-10 text-center">
        <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-white/4 text-muted-foreground">
          <Compass className="size-5" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-foreground">Watch &amp; Search Shell Ready</p>
          <p className="max-w-md text-xs text-muted-foreground">
            Player canvas, multimodal frame/transcript search, and RRF timeline markers will mount here.
          </p>
        </div>
      </div>
    </section>
  )
}
