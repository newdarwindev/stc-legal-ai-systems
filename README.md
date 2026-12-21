# Answering questions with citations

[Open the whiteboard](index.html) · [Presentation](presentation.html) · [Read the article](retrospective.html)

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

Open either HTML entry directly or serve the directory as static files. No build or external resources are required. The two entry files are identical. The article includes static diagrams and works without JavaScript.

Use ← and →, Page Up and Page Down, the controls or a horizontal swipe on the diagram. Keys 1–6 jump to an act. R replays a step and Shift+R restarts the act. Home and End jump to the first and last steps. The first step uses the act ID. Later steps add a one-based number, as in [the publication switch](presentation.html#replace/4). Article sections use those same six IDs.

For the cumulative board, export `#drawing` at the desired cue. Its direct children are `g[data-cue]` in global order from 1 through 20. The [full drawing](presentation.html#decide/4) uses the same 1260 × 536 viewBox. The article’s three static diagrams are in `#state`, `#tokens` and `#capacity-plan`.

## Archive

[Provenance and previous publications](history.html) links to the preserved pages, historical notes and [feedback instructions](feedback/README.md). Published fragments on the three entry pages still open their corresponding archived targets with JavaScript enabled. The feedback catalog belongs to those historical pages.

## Offline checks

Use an installed Chromium build and Node-resolvable Playwright Core. Set `CHROME` to the executable when needed and `CHROME_SINGLE_PROCESS=1` for constrained environments. The first test serves local files through Playwright request interception at the project URL, checks both entry paths and opens the file entry directly.

```sh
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

### Final interview edition (30 / 40 / 30)

- [Final whiteboard](final.html): 20 retained-SVG reveals (6 deployment, 8 process/evidence, 6 budget/eval).
- [Final written case study](final-retrospective.html). The earlier process and cloud boards and their deep links remain intact.

[Watch the guided diagram](final.html?view=watch) opens paused with captions on. On the manual board, **Watch** starts at the current step. The five-minute sequence gives 1:30 to deployment and recovery, 2:00 to intake and evidence, and 1:30 to budgets and evaluation. Link to any step by keeping its hash, for example [the failure drill](final.html?view=watch#failure/2).

Space plays or pauses and C toggles captions. Drag the timeline to seek and pause. The six act links, arrow keys, R and Shift+R still work. Use **VTT ↓** to download the 20 timed captions. The diagram runs locally without audio or a media file.

Run `node scripts/test_screening.cjs` with the Chromium setup above to check both modes.
