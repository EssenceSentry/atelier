import { RotateCw } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useState } from "react"
import { CopyButton, ErrorState } from "@/blocks/states"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { formatBytes, type S3Object } from "./source"

/** A request's three states. A newer request replaces an older one still in flight. */
export function useLoad<T>(request: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({
    loading: true,
  })
  const [attempt, setAttempt] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: the caller lists what the request depends on
  useEffect(() => {
    let current = true
    // Keep what is on screen while the next page loads, so nothing jumps.
    setState((now) => ({ data: now.data, loading: true }))
    request()
      .then((data) => current && setState({ data, loading: false }))
      .catch((cause: unknown) => {
        if (current)
          setState({
            error: cause instanceof Error ? cause.message : String(cause),
            loading: false,
          })
      })
    return () => {
      current = false
    }
  }, [...deps, attempt])
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { ...state, retry }
}

export function LoadError({
  what,
  message,
  retry,
}: {
  what: string
  message: string
  retry: () => void
}) {
  return (
    <ErrorState
      title={`Could not load ${what}`}
      action={
        <Button size="sm" variant="outline" onClick={retry}>
          <RotateCw /> Try again
        </Button>
      }
    >
      {message}
    </ErrorState>
  )
}

/** Where something lives, in full, with a way to take it. */
export function Uri({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cn("flex min-w-0 items-center gap-1", className)}>
      <code className="label-mono min-w-0 truncate rounded-md bg-muted px-2 py-1 text-xs text-ink-2">
        {value}
      </code>
      <CopyButton value={value} label="Copy" className="shrink-0" />
    </span>
  )
}

export function Tag({
  children,
  tone = "plain",
}: {
  children: ReactNode
  tone?: "plain" | "accent"
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        tone === "accent" ? "bg-primary-soft text-primary-ink" : "bg-muted text-ink-2"
      )}
    >
      {children}
    </span>
  )
}

/** A label over a value, for the facts beside a card. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-[13px]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="num min-w-0 truncate text-right font-medium">{children}</dd>
    </div>
  )
}

/** The objects under a prefix, as the bucket lists them. */
export function Files({ files, root }: { files: S3Object[]; root: string }) {
  const total = files.reduce((sum, file) => sum + file.size, 0)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Uri value={root} />
        <span className="num text-xs text-muted-foreground">
          {files.length} objects · {formatBytes(total)}
        </span>
      </div>
      <Table className="text-[13px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Key</TableHead>
            <TableHead className="text-right">Size</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Modified</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {files.map((file) => (
            <TableRow key={file.key}>
              <TableCell className="label-mono max-w-0 truncate text-xs">
                {file.key.split("/").slice(-1)[0]}
              </TableCell>
              <TableCell className="num text-right whitespace-nowrap">
                {formatBytes(file.size)}
              </TableCell>
              <TableCell className="num hidden text-right whitespace-nowrap text-muted-foreground sm:table-cell">
                {file.modified}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/** A segmented choice: one track, the chosen option raised out of it. */
export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string
  options: readonly { value: T; label: string; count?: string }[]
  value: T
  onChange: (next: T) => void
  className?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("flex max-w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1", className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex h-7 pointer-coarse:min-h-11 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === option.value
              ? "bg-raised text-foreground shadow-control"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {option.label}
          {option.count && (
            <span className="num text-xs text-muted-foreground">{option.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}
