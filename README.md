![Atelier. One figure in three of the Lumen theme's colourings.](.github/assets/banner.svg)

# Atelier

[![Quality](https://github.com/EssenceSentry/atelier/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/EssenceSentry/atelier/actions/workflows/ci.yml)

**Start your next internal tool with a screen you can already use.** A reviewer can move through a queue and inspect the evidence. An analyst can select observations in a plot and export them. Atelier gives you those interactions, their phone layouts, and the checks that keep them working as you replace the sample data with your own.

**[Component showcase](https://essencesentry.github.io/atelier/?s=examples)** · [Explore the gallery](https://essencesentry.github.io/atelier/) · [Motion playground](https://essencesentry.github.io/atelier/motion.html) · [3D pieces](https://essencesentry.github.io/atelier/pieces.html) · [Artifact recipes](https://essencesentry.github.io/atelier/#artifacts) · [Generate a project](#generate-a-project)

Aside turns the review station's queue and evidence pane into a transcript editor. Probability Lab uses the analysis layout to follow a single posterior draw through a model. The examples show how each app adapts the shared layout to a different workflow.

![The review screen in its Sweep layout: a slice of channels as rows, each with its model score and Yes, No and Unsure answers inline.](docs/media/review-station.webp)

## Pick the screen that fits the work

| Start with | When the person using it needs to… |
|---|---|
| **Review** | Work through a queue and record a decision with the evidence in view. Three layouts: Sweep (rows with inline answers, the default), Station (queue, evidence and controls side by side) and Focus (one item at a time). |
| **Monitor** | See which job needs attention and open its log. Overview leads with the run; Triage leads with the problem. Connect the monitor to a service with [server-sent events](packages/kit/src/lib/live.ts). |
| **Lab** | Change a parameter, drag on the plot to select observations, inspect any point, and export the matching rows. |
| **Report** | Read a finding alongside its figure, supporting measurements, and interpretation. Brief sets figures beside their text; Essay is one reading column. |

Every screen wears one theme, **Lumen**: translucent panels over a soft field of colour, in light and dark. Five choices vary it independently: colour (Lumen, Mist, Ember, Opal, Prism), type, corner shape, motion and backdrop, which includes eight drawn data-science backgrounds. Open the Theme control in the gallery to try them on any screen.

## Generate a project

With `uvx`, Node.js 24, and npm available:

```sh
uvx copier copy --trust --vcs-ref=HEAD https://github.com/EssenceSentry/atelier.git my-tool
cd my-tool
npm run dev
```

Choose a screen at the prompts. The generator also asks about single-page artifact builds, repository visibility, and GitHub Pages. The `--trust` flag allows the template to initialize Git, install dependencies and hooks, and set up Playwright's Chromium browser. `--vcs-ref=HEAD` generates the project from the current `main`. Without it, Copier uses the newest tag, which can be months older.

Replace the data in `src/lib/sample.ts` and the starter icon. The generated project includes the reusable blocks, shadcn/ui components, and chart styles. Later, run `uvx copier update --trust --vcs-ref=HEAD` from the generated project to bring in template updates.

## What the checks exercise

- Commit hooks check formatting, types, theme colors, workflow security, and commit attribution.
- Push checks build the app and take light and dark screenshots at desktop, laptop, and phone widths. They flag broken charts, clipped labels, panel overflow, and horizontal page scrolling. Artifact builds have a separate check.
- CI runs the checks and saves the screenshots. Generated projects also include Dependabot configuration and a weekly runtime-dependency audit.

## Explore the kit locally

```sh
npm ci
npm run gallery
```

Open the address Vite prints to switch screens, layouts and theme choices. To exercise a full generation locally, run `npm run try-template -- --kind review`. It creates a sample project and runs its own commit and push checks.

| Source | What you'll find |
|---|---|
| [Screen and component kit](packages/kit) | React and TypeScript screens, reusable blocks, Base UI controls, and Observable Plot figures |
| [Themes](packages/theme) | Shared typography, chart palettes, and layout tokens |
| [Gallery](apps/gallery) | Screen previews and browser checks |
| [Project template](template/) | The files and [Copier prompts](copier.yml) used by generated projects |

### Component studies and portable notebooks

The [live notebook](https://essencesentry.github.io/atelier/playground.html?view=notebook) brings the component studies onto one page. Jump to linked plots, run a SQL query in the browser, or try the image-review tools. To explore locally, open `/gallery.html` on the gallery server or run `npm run playground`. [Playground guide](apps/gallery/README.md#integration-playground)

For a one-off HTML notebook, the experimental prebuilt distribution packages native-library adapters and sample recipes into a portable page. Authors work in plain JavaScript with the prebuilt assets. [Artifact recipes and packager](packages/artifacts/README.md) · [Authoring skill](skills/atelier-artifacts/SKILL.md)
