export function addOrnaments(
  entries: Record<string, { day: string; night: string; shade: string; live?: object }>
): void
export function ornament(names: string | string[], options?: { size?: string }): HTMLElement
export function ornamentLayers(root: HTMLElement): { node: HTMLElement; depth: number }[]
