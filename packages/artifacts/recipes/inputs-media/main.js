const book = Atelier.notebook({
  title: "Interactive evidence",
  description: "Compare two palettes on the same illustrated landscape.",
  ornament: "fan",
})
// The contours match on the two sides of the comparison so the colour change is easy to see.
function landscape(sky, horizon, ridge, light) {
  const layers = Array.from({ length: 9 }, (_, i) => {
    const points = Array.from({ length: 161 }, (_, j) => {
      const y =
        182 +
        i * 31 +
        Math.sin(j * 0.048 + i * 0.2) * 44 +
        Math.cos(j * 0.111 - i) * 14 +
        Math.sin(j * 0.7 + i) * 3
      return `${j * 5},${Math.round(y)}`
    })
    return `<polygon points="0,450 ${points.join(" ")} 800,450" opacity="${0.18 + i * 0.067}"/>`
  })
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".58" stop-color="${horizon}"/></linearGradient></defs>
    <rect width="800" height="450" fill="url(#sky)"/><circle cx="524" cy="135" r="56" fill="${light}"/>
    <g fill="${ridge}">${layers.join("")}</g></svg>`
    )
  )
}
// check-colours: off. Fixed artwork colours let the reader compare lighting across themes.
const before = landscape("#a497ec", "#ffcca5", "#362452", "#fff3cf")
const after = landscape("#171638", "#8171bc", "#10112e", "#e0e2ff")
const morning = landscape("#7295cf", "#f5e3e4", "#23385b", "#fff5db")
// check-colours: on
const cell = book.cell({ id: "comparison", title: "Sliding image comparison", controls: true })
const media = Atelier.mount("media", cell.view, {
  type: "compare",
  before,
  after,
  position: 50,
  showSlider: false,
})
const z = Atelier.modules.inputs.z
Atelier.mount("inputs", cell.controls, {
  values: { position: 50, reviewer: "" },
  fields: [
    { key: "reviewer", label: "Reviewer", type: "text" },
    { key: "position", label: "Comparison position", type: "range", min: 0, max: 100 },
  ],
  schema: z.object({ reviewer: z.string().min(1), position: z.number().min(0).max(100) }),
  onChange: (values) =>
    void media.update({
      type: "compare",
      before,
      after,
      showSlider: false,
      position: values.position,
    }),
  onSubmit: (values) => Atelier.download("review.json", JSON.stringify(values)),
})
const slides = book.cell({ id: "gallery", title: "Evidence carousel" })
Atelier.mount("carousel", slides.view, {
  slides: [
    { src: morning, alt: "Mountain ridges at morning haze", title: "Morning haze" },
    { src: before, alt: "Mountain ridges at sunset", title: "Sunset" },
    { src: after, alt: "Mountain ridges at moonrise", title: "Moonrise" },
  ],
})
