# Answering questions with citations

[Open the whiteboard](index.html) · [Presentation](presentation.html) · [Read the article](retrospective.html)

Design a system that answers questions over large document collections, with citations. The candidate takes one question from a source passage to a versioned answer, then changes the source during a bulk import. All sizing and performance targets are hypothetical.

## Six acts

| Act | Steps | Question |
| --- | ---: | --- |
| [Scope](presentation.html#scope) | 3 | What should the reader be able to verify? |
| [Sizing](presentation.html#budget) | 3 | How much work fits in one question? |
| [API](presentation.html#contract) | 3 | When can a caller rely on an upload? |
| [Baseline](presentation.html#paths) | 3 | Where do ingestion and serving meet? |
| [Failure](presentation.html#replace) | 4 | Can a correction survive a retry and an in-flight read? |
| [Decision](presentation.html#decide) | 4 | What evidence would justify more capacity? |

Open either HTML entry directly or serve the directory as static files. No build or external resources are required. The two entry files are identical. The article includes static diagrams and works without JavaScript.

Use ← and →, Page Up and Page Down, the controls or a horizontal swipe on the diagram. Keys 1–6 jump to an act. R replays a step and Shift+R restarts the act. Home and End jump to the first and last steps. The first step uses the act ID. Later steps add a one-based number, as in [the publication switch](presentation.html#replace/4). Article sections use those same six IDs.

## Archive

[Provenance and previous publications](history.html) links to the preserved pages, historical notes and [feedback instructions](feedback/README.md). Published fragments on the three entry pages still open their corresponding archived targets with JavaScript enabled. The feedback catalog belongs to those historical pages.

## Offline checks

Use an installed Chromium build and Node-resolvable Playwright Core. Set `CHROME` to the executable when needed and `CHROME_SINGLE_PROCESS=1` for constrained environments. The first test serves local files through Playwright request interception at the project URL, checks both entry paths and opens the file entry directly.

```sh
node scripts/test_interview.cjs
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
