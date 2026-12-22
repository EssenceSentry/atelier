import { type ReactNode, useCallback, useState } from "react"
import { AppBar } from "@/blocks/app-bar"
import { BrowseView } from "./browse-view"
import { DatasetView } from "./dataset-view"
import { ModelView } from "./model-view"
import type { Kind } from "./source"

export const HUB_VIEWS = ["browse", "dataset", "model"] as const
export type HubView = (typeof HUB_VIEWS)[number]

const FIRST: Record<Kind, string> = { dataset: "travel-channels", model: "travel-probe" }
const readId = () => new URLSearchParams(location.search).get("id") ?? ""

/**
 * A hub for the datasets and models saved in a bucket. The view is the
 * caller's (so a URL can hold it); the open item's id rides in `?id=`.
 */
export function HubScreen({
  view = "browse",
  onView,
  product = "Lab hub",
  icon,
}: {
  view?: HubView
  onView?: (next: HubView) => void
  product?: string
  icon?: ReactNode
}) {
  // The id belongs to the view it was opened in. When the view changes from
  // outside (a toolbar, a link), the old id says nothing about the new view.
  const [item, setItem] = useState({ view, id: readId() })
  const id = item.view === view ? item.id : ""
  const open = useCallback(
    (kind: Kind | "browse", next = "") => {
      const url = new URL(location.href)
      if (next) url.searchParams.set("id", next)
      else url.searchParams.delete("id")
      history.replaceState(null, "", url)
      setItem({ view: kind, id: next })
      onView?.(kind)
    },
    [onView]
  )
  const crumbs =
    view === "browse"
      ? ["s3://ds-lab"]
      : [view === "dataset" ? "Datasets" : "Models", id || FIRST[view]]
  return (
    <div className="min-h-svh">
      <AppBar
        product={product}
        icon={icon}
        crumbs={crumbs}
        innerClassName="mx-auto max-w-[1360px]"
      />
      {view === "dataset" ? (
        <DatasetView id={id || FIRST.dataset} open={open} />
      ) : view === "model" ? (
        <ModelView id={id || FIRST.model} open={open} />
      ) : (
        <BrowseView open={open} />
      )}
    </div>
  )
}
