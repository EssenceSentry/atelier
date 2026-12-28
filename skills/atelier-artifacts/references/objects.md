<!-- Written by packages/artifacts/scripts/sheets.mjs. Edit the `about` and `moves` lines it reads. -->

# Ready-made 3D scenes and objects

Name one and it works: the packer embeds only what a page names. They share one
light and one set of colours, so any of them sit well together. Choose by what the
section says, and don't use one twice on a page. To find one, search this page for a
word from the section, such as `forecast` or `approval`, and look at the candidates
on their picture sheet.

## Live scenes for a cover

[Picture sheet](../assets/scenes.webp). Each one moves slowly and leans toward the
pointer. Use `cell({cover: true, artwork: "layers", …})`, or `Atelier.artwork(host, "layers")`
anywhere else.

| Scene | What it shows, and what it suits |
|---|---|
| `paths` | Seven rods that bend upward with a gold bead rolling along them: forecasts, a rising curve, a trade-off that turns |
| `layers` | Rounded plates that part and close under a gold bead: a breakdown, tiers, a stack |
| `towers` | A field of pillars rising and falling in turn: amounts, markets, a comparison |
| `knot` | A closed knot with a gold ring sliding along it: a feedback loop, dependencies, one connected system |
| `gyro` | Three rings turning around a gold core: balance, moving parts, uncertainty |
| `waves` | Parallel strands that carry a slow wave: signals, seasons, repeated measures |
| `bloom` | Petals opening around a gold centre: growth, parts of a whole, a good result |
| `steps` | A spiral stair with a gold bead on its way up: a process, progress, stages |
| `swatches` | A wheel of folding leaves: options, scenarios, variants of one idea |
| `ripples` | Rings that rise and fall around a gold bead: reach, response, an effect that spreads |

## Objects for a section, a figure or a cover

There are 120, by subject. Each one moves in its own way, leans toward the pointer,
floats over its shadow and is lit again for dark surfaces. Where it can't be drawn live, a
still takes its place. Use `cell({ornament: "coil", …})` for a section's corner, an
`ornament` on a featured metric, or a group such as `["gyro", "beads", "pebbles"]`, whose
first name is the largest.

### For any subject

[Picture sheet](../assets/objects-general.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `coil` | A spring between two gold beads: growth, momentum, elasticity | Is pressed together, springs back and turns |
| `gyro` | Three nested rings around a gold core: balance, moving parts | Every ring turns on its own axis, inside the one before |
| `stack` | Twisted layers under a gold bead: levels, steps, tiers | A quarter turn climbs from layer to layer, and the bead hops |
| `columns` | A field of pillars, one of them coral: amounts, comparison | The bead bounces from column to column, and each one gives a little |
| `arches` | Nested arches over a gold sun: openings, stages, outlook | The sun passes through, rises behind and comes back over the top |
| `orbit` | A ringed sphere with a gold moon: cycles, seasons, reach | The moon circles, and the sphere turns |
| `pebbles` | Balanced stones: judgement, calm, a careful trade-off | The stones rock against each other without falling |
| `abacus` | Beads on gold rods: counting, arithmetic, totals | One bead a row slides across, and later returns |
| `fan` | Swatches on a gold pin: options, scenarios, variants | Folds up and opens again |
| `hill` | A terraced peak: distribution, density, a most likely value | Sinks almost flat and grows back, with the bead riding on top |
| `blocks` | Three blocks and a bead: parts, assembly, structure | The top block jumps a quarter turn while the bead rolls aside |
| `quote` | Quotation marks, for a pull quote | The marks nod in turn, like someone speaking |
| `bloom` | Petals around a gold centre: parts of a whole, a good result | Closes to a bud and opens while it turns |
| `shell` | A closing spiral: iteration, refinement, narrowing down | Winds inward without end |
| `beads` | A ring of growing beads: sequence, progress, a time of year | The ring turns like a loading sign |
| `knot` | A trefoil knot: links, dependencies, one connected system | Turns while its colours run along it |
| `dial` | A ring with a filled arc: share, progress, a score | The bead leads round the ring, and the arc shortens and grows behind it |
| `waves` | Parallel waves: signals, seasonality, repeated measures | The waves travel |
| `tiles` | A relief of tiles: a grid of values, a heat map | A swell crosses the grid, and the colours follow the heights |
| `lens` | A glass lens over three beads: a closer look, evidence | Sweeps over the beads, which grow and bend in the glass |

### Collecting, cleaning and joining data

[Picture sheet](../assets/objects-data.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `silo` | Three drums stacked like the symbol for a database, with gold seams: databases, warehouses and stored records | A bead leaves the upper seam, drops past the middle drum and is shut into the lower one. Later it goes back |
| `funnel` | A deep funnel with a gold rim and beads inside: conversion, eligibility and narrowing a list | Beads circle down the wall and leave below one at a time, and the colour turns with them |
| `sieve` | A round sieve full of large and small beads: cleaning, filtering and removing noise | Shakes from side to side. The small beads fall through, the large ones stay |
| `pipes` | One pipe folded into a block of bends, with a clear stretch: pipelines, scheduled jobs and lineage | Gold beads run through it. The pipe swells as they pass, and its colour flows along with them |
| `zipper` | Two toothed ribbons, half closed by a gold slider: joins, matching records and merging tables | The slider runs up and down, and the teeth lock or part behind it |
| `carton` | An egg carton with five eggs, one empty cup and a glass egg above it: missing values, completeness and filling gaps | The glass egg lands in the empty cup and fills with colour. Then all six jump in turn |
| `drawers` | A small cabinet of six drawers with gold knobs: categories, catalogs and feature stores | Its drawers slide open and shut in turn |
| `tag` | A thick luggage tag on a gold loop: labels, annotation and prices | Swings on its loop and turns over to its other colour |
| `map` | A folded map with a gold pin in it: countries, regions and markets | The pin hops from panel to panel, and the folds give each time it lands |
| `book` | An open book with thick, curved pages: documentation, sources and data dictionaries | A leaf rises from the right, bends as it turns and settles on the left. The next one has another colour |

### Distributions and uncertainty

[Picture sheet](../assets/objects-chance.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `gauss` | A row of slats cut to the shape of a bell curve, with a gold bead on top: distributions, typical values and natural spread | The bead hops down one side. The slats fold flat, let it roll back and lift it up again for the other side |
| `pegs` | Rows of pegs above a row of slots, with beads piling up in them: chance, sampling and small effects that add up | Beads bounce left or right at every peg and pile up in the slots. Then the board turns over, and they run back |
| `dice` | Two rounded dice with raised pips: randomness, probability and risk | They take turns to roll onto another face |
| `violin` | A turned spindle on a gold rod, widest where values are common: comparing distributions, or data with two typical values | The small bulge runs into the large one, rides down and up with it, and they part again |
| `whisker` | A drum on a gold rod between two caps: ranges, quartiles, and typical against extreme | The drum slides and stretches from one sample to the next, and the caps follow |
| `sleeve` | A gold line running inside a curved glass tube: confidence intervals, expected ranges and tolerance | The tube tightens until it holds the line still, then widens and lets it snake about |
| `coin` | A thick coin with a milled gold rim: coin-flip baselines, yes or no, and even odds | Twirls on its edge, tips over, rattles until it lies flat and gets up again |
| `tail` | Discs standing in a row, from one tall one down to tiny ones: the long tail, skew and rare events | Gold beads hop down from disc to disc and off the far end |
| `stray` | Pale beads in neat rows, a gold ring where one is missing and a coral bead outside: outliers, anomalies and the odd case | The stray circles the others, drops into its place, rests there and leaves again |
| `jar` | A glass jar of mixed beads with a gold lid: random draws, samples and mixtures | The beads stir, and the top ones jump toward the lid in turn |

### Shapes and relationships

[Picture sheet](../assets/objects-charts.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `scatter` | Beads floating around a long gold rod: correlation, regression and trends | The rod swings to a new slope, and the beads catch up one by one and close in on it |
| `saddle` | A curved saddle with a fine grid across it and a gold bead on top: response surfaces, optimization and an unstable balance | The bead slips off one side of the ridge, the saddle tips to bring it back, and it slips off the other |
| `river` | A wide ribbon that divides into three, like a delta: allocation, attribution and where a total goes | Gold beads run down the branches, which take turns to be the widest |
| `waterfall` | Floating blocks that step up and down between two columns: what drove a change, contributions and SHAP values | The steps fold flat and grow back in order, and the last column follows the total |
| `cube` | Twenty-seven small cubes packed into one: data cubes, tensors and slicing by dimension | The top and the bottom layer take turns to slide out, turn and slide back |
| `chord` | A thick ring with coloured threads stretched across it: links between groups, co-occurrence and flows | Its threads are plucked one after another and tremble while the ring turns |
| `axes` | Three rods meeting at a gold corner, with one bead between them: features, dimensions and position | The bead wanders while thin arms keep it tied to each axis |
| `aspect` | One solid whose outlines are a triangle, a square and a circle: projections, points of view and dimension reduction | Glides up to each outline in turn and fits it exactly |
| `strata` | A slab of ground cut open to show wavy layers: composition over time, stacked shares and history | Each layer swells in turn, and the others make room |
| `weave` | A square of woven strips, indigo one way and coral the other: cross-tabs, interactions and two factors at once | The strips slide row by row, then column by column, every other one the other way |

### How models work

[Picture sheet](../assets/objects-learning.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `tree` | A tree of beads and rods that forks three times: decision trees, rules and segments | A gold bead rolls down to another leaf each time, and the way it took fills with colour behind it |
| `forest` | A grove of small rounded trees of different heights: random forests, ensembles and many opinions | They sway in a light wind, and one after another gives a start and turns coral |
| `network` | Columns of beads joined by thin rods: neural networks, layers and inference | A pulse enters on the left, spreads through the layers and leaves by one bead |
| `bowl` | A wide bowl with contour lines and a gold bead at the bottom: optimization, training loss and convergence | The bead circles down and leaves a trail while the bowl rocks under it. Then it is tossed back to the rim |
| `cluster` | Three clumps of beads, each around a gold centre: clustering, segments and audiences | The gold centres trade clumps, and every bead takes the colour of the nearest one |
| `divide` | A glass pane standing between two groups of beads: classification, decision boundaries and telling two cases apart | The pane swings too far one way, then the other, and settles in the widest gap |
| `attention` | A row of beads with arcs fanning out from one of them: attention, which inputs matter and links across a text | The focus passes from bead to bead, and each time other arcs swell |
| `sheaf` | A bundle of rods gathered at the waist by a gold ring: compression, embeddings and bottlenecks | The ring slides up and down, and the rods bunch up and spread around it |
| `wire` | A wire bent through a row of beads, beside a straight gold one: overfitting, smoothing and simpler models | Lets go of the beads and trembles into a smooth curve, then strains to touch every one again |
| `mixer` | A small console with three sliders and a gold knob: tuning, hyperparameters and settings | The sliders glide to a new setting, the knob turns after them, and a button goes in |

### Tests, comparisons and choices

[Picture sheet](../assets/objects-judging.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `target` | A round target with three darts in it: goals, accuracy, precision and recall | One by one the darts come out and strike again, first close together and later wide |
| `scales` | Balance scales with a gold beam and beads in both pans: comparing options, fairness, and cost against benefit | A gold bead hops across and the beam comes level. It hops back, and the beam tips |
| `sorter` | A board with a round, a square and a three-sided hole, and the shapes that fit them: classification, validation and misfits | Each shape drops through its own hole. The cube tries the round one first and bounces off |
| `cutoff` | Rods of rising height crossed by a level sheet of glass: thresholds, alert rules and who qualifies | The sheet moves up and down, and only what stands above it takes on colour |
| `podium` | A three-step podium with a bead on each step, the gold one on top: rankings, benchmarks, leaderboards and the best model | The beads hop past each other and change places until each has been first |
| `tubes` | Two glass tubes in a stand, filled to different heights: experiments, A/B tests and lift over a control | Both drain and fill at the same pace, and one stops sooner |
| `compass` | A round compass with a gold needle: goals, direction and alignment | The needle swings past its mark, comes back and settles, then turns to the next |
| `level` | A builder’s level with a bubble in a glass vial: calibration, bias and checking a balance | Tilts one way and the other, and the bubble runs to the higher end a little late |
| `caliper` | A caliper closed around a sphere, with a gold wheel: measurement, evaluation metrics and effect size | The sphere grows and shrinks, and the jaws follow it exactly |
| `signpost` | A gold post with three boards pointing different ways: options, recommendations and next steps | Two boards swing round to point where the third does, and later turn away again |

### Forecasts, cycles and change

[Picture sheet](../assets/objects-time.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `hourglass` | A glass hourglass with coral beads: time left, latency and waiting | The beads run down one by one. Then the glass turns over, and they start again |
| `cradle` | Five beads hanging in a row from a gold frame: cause and effect, lag and momentum | The end beads swing out in turn, and the three between them only tremble |
| `horn` | Nested glass shells that widen to the right around a gold line: forecasts, growing uncertainty and scenarios | The mouth narrows and widens, and the line ripples inside it |
| `calendar` | A desk calendar on two gold rings: schedules, daily figures and deadlines | A bead hops from day to day and turns each one over. After a week the whole month turns over in a wave |
| `metronome` | A metronome with a gold weight on its arm: cadence, refresh rates and routines | The arm ticks from side to side, and the lower its weight slides, the faster it goes |
| `tank` | A glass globe half full of coloured liquid: stock, capacity and how full something is | Fills, drains and settles, with a slow slosh after each change |
| `dune` | A dune with one sharp, curving crest under a gold sun: data drift, slow change and moving baselines | The crest wanders, fine ripples run across the slope, and the sun passes over |
| `helix` | Two strands twisting round each other, joined by rungs: paired data and series that move together | Turns on its axis while gold climbs from rung to rung |
| `pulse` | A thick line, flat except for one sharp beat, with a gold bead at the end: monitoring, health checks and live status | The beat grows at one end, runs along the line and is taken in by the bead |
| `phases` | Seven moons in an arc, from dark to full and back, the full one gold: cycles, stages and seasons | The light passes along the arc, and each moon goes through its whole month |

### How an agent reasons

[Picture sheet](../assets/objects-thinking.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `chat` | Two speech bubbles, one large and one small: questions, prompts and assistants | Three beads hop as while someone types. Then the answer pops up and writes itself |
| `cycle` | Three thick arrows chasing each other round a gold bead: plan, act and check, iteration and feedback | They run a third of the way round, pause and go on, and their tails stretch as they set off |
| `window` | A glass box around the middle of a long row of beads: context windows, moving averages and limited memory | The row steps through while the box glides along it. Beads take on colour inside and lose it when they leave |
| `tokens` | Lines of text as bars, cut into pieces of uneven length: tokens, splitting text and cost per call | Line by line the pieces step forward and come apart, then close up again |
| `index` | An open box of cards, one standing above the rest: memory, lookups and search indexes | Cards rise one at a time, take on colour and drop back |
| `chain` | Five heavy links of different colours: step-by-step reasoning, dependencies and provenance | Goes slack and buckles from the bottom. Then a tug at the top pulls it tight link by link |
| `magnet` | A horseshoe magnet with gold tips and beads clinging to it: retrieval, search and matching | Lets its coral beads fall among pale ones. The coral ones fly up again, and the pale ones stay |
| `maze` | A square maze in relief with a gold bead: planning, exploration, and trial and error | The maze tips, and the bead rolls into a dead end, backs out and finds the way through |
| `hanoi` | Three pegs and three discs of different sizes: breaking a task down, recursion and order of steps | The discs make the seven moves that solve the puzzle, then take them back |
| `bellows` | A pleated concertina between two end plates: summaries, compression and compacting a long context | Squeezes nearly flat, then opens out again |

### Tools and workflows

[Picture sheet](../assets/objects-doing.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `gears` | Three meshed gears of different sizes: automation, mechanisms and how parts affect each other | Each one drives the next, at its own speed |
| `plug` | A plug and a socket on two loose cables: integrations, APIs and connectors | They meet, colour runs from one cable into the other and back, and they part |
| `arm` | A jointed arm with a two-finger grip holding a bead: actions, automation and tool use | Swings over, sets the bead down on the other side and lets go. Then it takes it back |
| `terminal` | A thick window with bars for lines of text: code, commands and logs | Each line is typed at the prompt, then moves up to make room for the next |
| `multitool` | A folding pocket tool with three tools out: skills, toolkits and choosing a method | One tool at a time folds into the handle and comes out again with a click |
| `switch` | One large pill-shaped switch with a gold-rimmed knob: settings, feature flags, and on or off | The knob is pressed and slides across, and the colour follows it |
| `checklist` | A clipboard with four rows, a gold clip and a pencil: tasks, quality checks and progress | The pencil hops from row to row and ticks each one off. Then the sheet is clean again |
| `domino` | A long curve of dominoes, the first one gold: triggers and knock-on effects | They fall one after another round the curve, then get up again from the far end |
| `parcel` | A box with its flaps open and a shape rising out of it: releases, deployments and deliveries | The shape turns and sinks in, and the flaps close over it. A knock, and it is out again |
| `conveyor` | A belt on rollers that runs under an arch: batch jobs, queues and throughput | Pale blocks go in on one side, stop under the arch and come out in colour |

### Several agents, and people

[Picture sheet](../assets/objects-together.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `hub` | A large bead with six rods out to smaller ones: orchestrators, delegation and routing | Gold beads run out along one rod at a time, stop inside the bead there and come home |
| `ramps` | A zigzag of ramps, one below the other: handoffs, workflows and stages in order | A gold bead rolls from ramp to ramp, then rides a lift back up |
| `swarm` | A flock of small darts, one of them gold: many agents at once, crowds and simulation | They wheel round together like birds, and each keeps its place |
| `hive` | A honeycomb with honey in some of its cells: shared work, worker pools and many small tasks | Cells rise, fill, sink and empty again, in turn across the comb |
| `lanes` | Four lanes with a capsule in each and a gold finish line: parallel runs, concurrency and time to finish | They set off together, come in one after the other and wait for the last |
| `mobile` | Thin gold arms hanging from a hook, with a shape balanced at each end: teams, hierarchies and balance | The arms turn at different speeds and stay in balance |
| `council` | Seven figures around a round table: review panels, voting and consensus | They lean in one at a time and change colour until all agree. Then all nod |
| `braid` | Three thick strands plaited into one: merging work, combined models and shared effort | The strands run over and under each other without end |
| `dolls` | Four nesting dolls, the largest standing open and empty: subagents, nested tasks and levels of detail | One after another they open, take in the next one down and close, until one is left. Then all come out again |
| `team` | Three pawns of different heights, one with a gold head: people, roles and audiences | One at a time hops forward and bows, while the others lean in to look |

### Limits, approval and safety

[Picture sheet](../assets/objects-trust.webp).

| Object | What it shows, and what it suits | How it moves |
|---|---|---|
| `shield` | A curved shield with a gold centre: guardrails, protection and security | Beads bounce off its face, and it gives on the side that was hit |
| `barrier` | A striped barrier arm on a post, with a gold bead waiting: approvals, permissions and a human go-ahead | The arm lifts, lets the bead through and comes down behind it. Later it lets it back |
| `stamp` | A round-handled stamp above a card with a gold seal: sign-off, certification and reviewed work | The old seal sinks away. The stamp comes down, presses and leaves a new one |
| `padlock` | A padlock with a gold shackle: access, privacy and secrets | The shackle swings back and snaps shut, holds against two tugs, and comes open at a turn of the keyhole |
| `cloche` | A glass dome with a spinning top under it: sandboxes, trial runs and isolated tests | The top slows, leans until it touches the glass and rights itself. Nothing gets out |
| `battery` | A clear battery on its side with four coloured cells: budget left, usage limits and energy | Runs down cell by cell, then fills up again from the left |
| `anchor` | An anchor hanging from a gold ring and a link of chain: answers grounded in sources, fixed references and stability | Swings as if in a slow current and comes to rest |
| `bell` | A bell with a gold clapper: alerts, escalation and asking for attention | Swings twice, with the clapper always a little late, and rests |
| `parachute` | A striped canopy with a gold weight below it: fallbacks, rollback and failing safely | Rocks on its way down, folds and drops, then fills with a jolt |
| `reels` | Two tape reels with the tape running between them: traces, logs and audit trails | The tape winds from one reel to the other, stops and winds back, and the emptier reel turns faster |
