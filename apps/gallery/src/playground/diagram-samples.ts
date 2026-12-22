/** One example per Mermaid diagram type, each about the same data-science work. */
export type DiagramSample = {
  id: string
  name: string
  /** What the type is for, in a few words. */
  use: string
  source: string
}

export const diagramSamples: DiagramSample[] = [
  {
    id: "flowchart",
    name: "Flowchart",
    use: "Steps, decisions and loops",
    source: `flowchart LR
  accTitle: Training pipeline
  accDescr: Raw events are cleaned, labelled if needed, used to train a classifier and evaluated before release.
  A[(Raw events)] --> B[Clean and deduplicate]
  B --> C{Enough labels?}
  C -- yes --> D[Train classifier]
  C -- no --> E[Request annotation]
  E --> B
  subgraph Review
    F[Evaluate on holdout] --> G([Release candidate])
  end
  D --> F`,
  },
  {
    id: "sequence",
    name: "Sequence",
    use: "Who asks whom, in order",
    source: `sequenceDiagram
  accTitle: Scoring a sample
  accDescr: An analyst runs a notebook cell, which queries the warehouse and scores the rows with a model.
  participant A as Analyst
  participant N as Notebook
  participant W as Warehouse
  participant M as Model
  A->>N: Run cell
  activate N
  N->>W: Query sample
  W-->>N: 2,400 rows
  N->>M: Score rows
  M-->>N: Probabilities
  Note over N,M: Scores are cached by row hash
  N-->>A: Chart and table
  deactivate N`,
  },
  {
    id: "class",
    name: "Class",
    use: "Types and how they relate",
    source: `classDiagram
  accTitle: Modelling types
  class Dataset {
    +String name
    +int rows
    +split(ratio) Dataset
  }
  class Model {
    +fit(Dataset)
    +predict(Dataset) Scores
  }
  class Probe
  class Scores {
    +float[] values
    +threshold(t) Labels
  }
  Model <|-- Probe
  Model ..> Dataset : reads
  Model --> Scores : produces`,
  },
  {
    id: "state",
    name: "State",
    use: "What a thing can become",
    source: `stateDiagram-v2
  accTitle: A notebook run
  [*] --> Queued
  Queued --> Running: worker free
  Running --> Succeeded: all cells pass
  Running --> Failed: error
  Failed --> Queued: retry
  Running --> Paused: pause
  Paused --> Running: resume
  Succeeded --> [*]`,
  },
  {
    id: "er",
    name: "Entity relationship",
    use: "Tables and their keys",
    source: `erDiagram
  accTitle: Scoring tables
  CHANNEL ||--o{ VIDEO : uploads
  VIDEO ||--o{ SCORE : receives
  MODEL ||--o{ SCORE : produces
  CHANNEL {
    string id PK
    string title
    int subscribers
  }
  VIDEO {
    string id PK
    string channel_id FK
    date published
  }
  SCORE {
    string video_id FK
    string model_id FK
    float value
  }
  MODEL {
    string id PK
    string version
  }`,
  },
  {
    id: "gantt",
    name: "Gantt",
    use: "Work against a calendar",
    source: `gantt
  accTitle: Model release plan
  title Model release plan
  dateFormat YYYY-MM-DD
  axisFormat %d %b
  section Data
  Collect labels      :done, a1, 2026-10-05, 7d
  Audit sample        :active, a2, after a1, 4d
  section Model
  Train candidates    :b1, after a2, 6d
  Evaluate holdout    :crit, b2, after b1, 3d
  section Release
  Review with product :c1, after b2, 2d
  Ship                :milestone, c2, after c1, 0d`,
  },
  {
    id: "timeline",
    name: "Timeline",
    use: "What happened when",
    source: `timeline
  accTitle: Classifier releases
  title Classifier releases
  2025 : Keyword rules
  2026 Q1 : Linear probe : First holdout
  2026 Q2 : Thumbnail model
  2026 Q4 : Two-stage ranking : Weekly audit`,
  },
  {
    id: "mindmap",
    name: "Mindmap",
    use: "A topic and its branches",
    source: `mindmap
  root((Model quality))
    Data
      Coverage
      Label noise
    Training
      Features
      Regularisation
    Evaluation
      Holdout
      Slices
    Monitoring
      Drift
      Alerts`,
  },
  {
    id: "git",
    name: "Git graph",
    use: "Branches and merges",
    source: `gitGraph
  accTitle: A feature branch
  commit id: "baseline"
  branch features
  checkout features
  commit id: "embeddings"
  commit id: "calibration"
  checkout main
  commit id: "fix labels"
  merge features tag: "v2"
  commit id: "release"`,
  },
  {
    id: "journey",
    name: "User journey",
    use: "How each step feels",
    source: `journey
  accTitle: Reviewing a queue
  title Reviewing a queue
  section Open
    Find the slice: 4: Reviewer
    Read the guideline: 3: Reviewer
  section Decide
    Scan evidence: 5: Reviewer
    Record answers: 5: Reviewer
    Resolve unsure: 2: Reviewer, Lead
  section Close
    Export decisions: 4: Lead`,
  },
  {
    id: "pie",
    name: "Pie",
    use: "Parts of one whole",
    source: `pie showData
  accTitle: Spend by warehouse
  title Spend by warehouse
  "Ingest" : 42
  "Transform" : 27
  "Dashboards" : 18
  "Ad hoc" : 13`,
  },
  {
    id: "quadrant",
    name: "Quadrant",
    use: "Two axes, four answers",
    source: `quadrantChart
  title Which experiments to run next
  x-axis Low cost --> High cost
  y-axis Low value --> High value
  quadrant-1 Plan carefully
  quadrant-2 Do now
  quadrant-3 Skip
  quadrant-4 Reconsider
  Calibration: [0.2, 0.8]
  New labels: [0.7, 0.85]
  Bigger model: [0.85, 0.4]
  Rule cleanup: [0.25, 0.3]`,
  },
  {
    id: "xychart",
    name: "XY chart",
    use: "A quick bar or line",
    source: `xychart-beta
  title "Weekly spend"
  x-axis [W1, W2, W3, W4, W5, W6]
  y-axis "Thousand USD" 0 --> 14
  bar [11.2, 11.8, 12.1, 9.7, 9.3, 9.4]
  line [11.2, 11.8, 12.1, 9.7, 9.3, 9.4]`,
  },
  {
    id: "sankey",
    name: "Sankey",
    use: "Where a quantity flows",
    source: `sankey-beta
Crawled,Scored,1800
Crawled,Skipped,600
Scored,Travel,640
Scored,Not travel,1160
Travel,Reviewed,410
Travel,Pending,230`,
  },
  {
    id: "radar",
    name: "Radar",
    use: "Profiles across measures",
    source: `radar-beta
  title Model comparison
  axis p["Precision"], r["Recall"], c["Calibration"], s["Speed"], k["Cost"]
  curve a["Probe"]{0.82, 0.71, 0.9, 0.95, 0.9}
  curve b["Two-stage"]{0.91, 0.84, 0.8, 0.6, 0.5}
  max 1
  min 0`,
  },
  {
    id: "treemap",
    name: "Treemap",
    use: "Sizes inside sizes",
    source: `treemap-beta
"Compute"
    "Ingest": 42
    "Transform": 27
"Serving"
    "Dashboards": 18
    "Ad hoc": 13`,
  },
  {
    id: "kanban",
    name: "Kanban",
    use: "Work by stage",
    source: `kanban
  todo[To do]
    t1[Audit thumbnails]
    t2[Add holdout slice]
  doing[In progress]
    t3[Calibrate scores]
  done[Done]
    t4[Fix label join]
    t5[Ship v2]`,
  },
  {
    id: "architecture",
    name: "Architecture",
    use: "Services and their links",
    source: `architecture-beta
  group pipeline(cloud)[Pipeline]
  service store(database)[Warehouse] in pipeline
  service train(server)[Training] in pipeline
  service bucket(disk)[Artifacts] in pipeline
  service app(internet)[Review app]
  store:R --> L:train
  train:R --> L:bucket
  bucket:B --> T:app`,
  },
  {
    id: "block",
    name: "Block",
    use: "A layout you place by hand",
    source: `block-beta
  columns 3
  a["Ingest"] b["Transform"] c["Serve"]
  d["Queue"]:2 e["Cache"]`,
  },
  {
    id: "requirement",
    name: "Requirement",
    use: "What must hold, and what proves it",
    source: `requirementDiagram
  requirement precision {
    id: 1
    text: Precision at least 0.9 on holdout
    risk: medium
    verifymethod: test
  }
  element holdout_report {
    type: notebook
  }
  holdout_report - verifies -> precision`,
  },
]
