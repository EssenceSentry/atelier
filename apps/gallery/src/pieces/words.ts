/** Splits a piece's `about` into what it shows and what it suits. */
export function words(about: string) {
  const [shows, suits = shows] = about.split(": ")
  return { shows, suits }
}

/** Pictures by name. They stay files of their own, so each loads with its piece. */
export const byName = (files: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(files).map(([path, url]) => [path.replace(/^.*\/|\.webp$/g, ""), url])
  )
