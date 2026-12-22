import type * as React from "react"

export function createPageArt(react: typeof React): React.ComponentType<{
  scene: { surface: string; material: string; parts?: number; rows?: number; cols?: number }
  poster: string
}>
