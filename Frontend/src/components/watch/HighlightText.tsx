import { Fragment, useMemo } from "react"

interface HighlightTextProps {
  text: string
  query: string
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export function HighlightText({ text, query }: HighlightTextProps) {
  const tokens = useMemo(() => {
    const terms = Array.from(
      new Set(
        query
          .trim()
          .split(/\s+/)
          .map((t) => t.trim())
          .filter((t) => t.length >= 2)
      )
    )
    if (terms.length === 0) return null
    const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi")
    return { pattern, lowerSet: new Set(terms.map((t) => t.toLowerCase())) }
  }, [query])

  if (!tokens) {
    return <>{text}</>
  }

  const parts = text.split(tokens.pattern)

  return (
    <>
      {parts.map((part, idx) =>
        tokens.lowerSet.has(part.toLowerCase()) ? (
          <mark
            key={idx}
            className="rounded-xs bg-[#8B5CF6]/25 px-0.5 font-medium text-foreground"
          >
            {part}
          </mark>
        ) : (
          <Fragment key={idx}>{part}</Fragment>
        )
      )}
    </>
  )
}
