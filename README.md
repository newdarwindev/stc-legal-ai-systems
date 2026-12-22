# STC Legal AI · Retrieving the right passage

[Whiteboard](index.html) · [Watch with captions](final.html?view=watch) · [Detailed retrospective](final-retrospective.html) · [Archive](history.html)

When does the timer start in live mode? Follow query q8 to page 8, trace the accepted edit that made L8 searchable, then replay the retrieval and release failures. The manual, deployment, cutoffs and outcomes are synthetic. The [tool ledger](final-retrospective.html#tooling) distinguishes owner reports from period references.

| Act | Steps | Watch interval | Path |
| --- | --- | --- | --- |
| [Question](final.html#question/1) | 1 | 0:00–0:15 | Retrieval |
| [Receipt](final.html#receipt/1) | 2–5 | 0:15–1:15 | Ingestion |
| [Publish](final.html#publish/1) | 6–9 | 1:15–2:15 | Ingestion |
| [Search](final.html#search/1) | 10–13 | 2:15–3:15 | Retrieval |
| [Serve](final.html#serve/1) | 14–17 | 3:15–4:15 | Retrieval |
| [Release](final.html#release/1) | 18–20 | 4:15–5:00 | Retrieval |

Ingestion gets 8 steps and 120 seconds (40%). Retrieval gets 12 steps and 180 seconds (60%). Every 15-second cue adds a retained SVG group to `#drawing`. [The completed drawing](final.html#release/3) uses a 1260 × 536 viewBox. Open the files directly or serve this folder as a static site. The article works without JavaScript.

Use arrows, Page Up/Down or swipe. Keys 1–6 select an act. R replays a step, Shift+R restarts the act and Home/End jump to the ends. **Watch** plays from the current step. A [direct Watch link](final.html?view=watch#serve/2) opens paused. Space plays or pauses, C toggles captions and scrubbing pauses. Download the same 20 cues with **VTT ↓**. Playback is local and silent.

## Link compatibility

The [previous board](archive/final-26e6852/final.html), [Watch mode](archive/final-26e6852/final.html?view=watch) and [article](archive/final-26e6852/final-retrospective.html) retain the assets from 26e6852. Old final board hashes for `topology`, `failure`, `intake`, `evidence`, `budgets` and `eval` open that edition with the original step and query string. Old article anchors remain in the current text. Older index fragments still open their respective boards.

## Previous process edition

[Presentation](presentation.html) · [Article](retrospective.html)

Design a system that answers questions over large document collections, with citations. The candidate takes one question from a source passage to a versioned answer, then changes the source during a bulk import. All sizing and performance targets are hypothetical.

## Six acts

| Act | Steps | Question |
| --- | ---: | --- |
| [Scope](presentation.html#scope) | 3 | What should a citation open? |
| [Sizing](presentation.html#budget) | 3 | How much can we do while the reader waits? |
| [API](presentation.html#contract) | 3 | When can we say an upload is safe? |
| [Paths](presentation.html#paths) | 3 | Which questions deserve a second call? |
| [Failure](presentation.html#replace) | 4 | Why is a one-line correction still waiting? |
| [Decision](presentation.html#decide) | 4 | What would make us change the design? |

Open either HTML entry directly or serve the directory as static files. No build or external resources are required. The article includes static diagrams and works without JavaScript.

Use ← and →, Page Up and Page Down, the controls or a horizontal swipe on the diagram. Keys 1–6 jump to an act. R replays a step and Shift+R restarts the act. Home and End jump to the first and last steps. The first step uses the act ID. Later steps add a one-based number, as in [the publication switch](presentation.html#replace/4). Article sections use those same six IDs.

For the cumulative board, export `#drawing` at the desired cue. Its direct children are `g[data-cue]` in global order from 1 through 20. The [full drawing](presentation.html#decide/4) uses the same 1260 × 536 viewBox. The article’s three static diagrams are in `#state`, `#tokens` and `#capacity-plan`.

## Archive

[Provenance and previous publications](history.html) links to the preserved pages, historical notes and [feedback instructions](feedback/README.md). Published fragments on the three entry pages still open their corresponding archived targets with JavaScript enabled. The feedback catalog belongs to those historical pages.

## Offline checks

Use an installed Chromium build and Node-resolvable Playwright Core. Set `CHROME` to the executable when needed and `CHROME_SINGLE_PROCESS=1` for constrained environments. The first test serves local files through Playwright request interception at the project URL, checks both entry paths and opens the file entry directly.

```sh
node scripts/test_screening.cjs
node scripts/test_cloud.cjs
node scripts/test_interview.cjs
node scripts/test_cumulative.cjs
node scripts/test_inspiration.cjs
node scripts/test_presentation.cjs
node scripts/test_retrospective.cjs
node scripts/test_evaluation.cjs
node scripts/test_companion.cjs
node scripts/test_production.cjs
node scripts/test_board.cjs
node scripts/test_browser.cjs
node scripts/test_deck.cjs
python3 -B scripts/test_feedback.py
python3 -B scripts/collect_feedback.py --check
```

### Cloud deployment view

- [Cumulative deployment whiteboard](cloud.html): 18 reveals locating ingress, compute, stores, the provider boundary and rollout gates. The historical component set is marked separately from the reference topology.
- [Infrastructure case study](cloud-retrospective.html): deployment, failure domains, capacity, budgets and release decisions.
