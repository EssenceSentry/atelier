import { iconPaths, type MotionKind } from "@atelier/theme/motion"

export function MotionIcon({ kind, on }: { kind: MotionKind; on: boolean }) {
  return (
    <svg
      className="at-motion-icon"
      data-icon={kind}
      data-on={on}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {iconPaths(kind, on).map((d, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: Each path keeps its position across both poses.
        <path key={i} d={d} />
      ))}
    </svg>
  )
}
