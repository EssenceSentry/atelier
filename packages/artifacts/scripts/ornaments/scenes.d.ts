/** `about` says what an object shows and, after a colon, what it suits. */
type Piece = { about: string; moves: string; glsl: string; every: number }

export const families: Record<string, { title: string; scenes: Record<string, Piece> }>
export const scenes: Record<string, Piece>
