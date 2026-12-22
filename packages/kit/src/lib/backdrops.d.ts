export type BackdropKind =
  | "contours"
  | "embedding"
  | "flow"
  | "ridgeline"
  | "network"
  | "matrix"
  | "regression"
  | "series"
export const BACKDROP_KINDS: BackdropKind[]
/** Draws `kind` into the canvas at its current CSS size, in the active theme's colours. */
export function drawBackdrop(canvas: HTMLCanvasElement, kind: BackdropKind, seed?: number): void
