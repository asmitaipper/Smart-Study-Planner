# RecallGrid — Smart Study Planner

**RecallGrid** is an adaptive exam timetable and spaced-repetition study planner built around practical learning science — interleaved scheduling, active-recall intervals, and transparent exam readiness scoring.

## Live Demo

**[https://asmitaipper.github.io/Smart-Study-Planner/](https://asmitaipper.github.io/Smart-Study-Planner/)**

---

## Core Features

- **7-Day Interleaved Study Grid (`1`)** — Interactive weekly timetable across `Morning`, `Afternoon`, and `Evening` slots. Click any block to mark studied, reschedule, or edit; hover empty cells to add sessions.
- **One-Click "Auto-Plan Week" Scheduler (`A`)** — Automatically fills the next 7 days weighted by **exam proximity**, **syllabus gaps**, and **confidence level (1–5)**, applying a repeat penalty so the same subject isn't crammed back-to-back. Preserves completed study history.
- **Spaced-Repetition Recall Queue (`2`)** — SM-2 inspired revision engine with active-recall prompts, mini SVG **forgetting-curve retention decay** charts (`R = e^(-t/S)`), and adaptive ratings (`Again`, `Hard`, `Good`, `Easy`) that update review intervals and ease factors.
- **Subjects & Exam Readiness (`3`)** — Track exam countdowns, credits, chapter completion (`−`/`+` steppers), and confidence sliders with a transparent readiness formula: `50% syllabus + 30% confidence + 20% recall consistency`. Automatically flags subjects needing attention when an exam is ≤10 days away and readiness is below `65%`.
- **Insights & Calendar Export (`4`)** — Planned vs completed study-hours SVG chart for the next 7 days, honest rule-based study advisor nudges, **RFC 5545 `.ics` export** (both study blocks & exam dates), JSON backup/restore, and automatic migration for legacy `smart_study_tasks` data.
- **Warm Library Palette** — Light ivory-alabaster (`#faf5ef`) with pastel **clay terracotta** (`#c06244`), **fjord teal** (`#447885`), and **saffron** (`#c49033`) accents paired with `Fraunces` + `Plus Jakarta Sans` + `JetBrains Mono`.

---

## Project Structure

```text
Smart-Study-Planner/
├── assets/
│   └── favicon.svg      # RecallGrid block icon
├── css/
│   └── styles.css       # Warm ivory, clay terracotta & fjord-teal design system
├── js/
│   ├── icons.js         # Inline SVG icon registry
│   ├── data.js          # Seed data, readiness formula, SM-2 recall, auto-planner & .ics export
│   ├── store.js         # localStorage persistence & legacy task detection
│   └── app.js           # UI controller for Week Grid, Recall Queue, Exams & Insights
├── index.html           # Shell and modals
├── LICENSE              # MIT License
└── README.md
```

---

## Run Locally

```bash
git clone https://github.com/asmitaipper/Smart-Study-Planner.git
cd Smart-Study-Planner
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000).

---

## Author

Built by **Asmita Ipper** · Licensed under the [MIT License](LICENSE).
