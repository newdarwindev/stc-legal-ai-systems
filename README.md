# STC Legal AI

## [STC Legal AI · Ingestion under load](presentation.html)

The offline presentation follows the [written retrospective](retrospective.html) through seven scenes and 44 steps. Jump to [case ingestion](presentation.html#cloud), [recovery and capacity](presentation.html#recovery), [queue operations](presentation.html#chatops), [lawyer review](presentation.html#review), [paired replay](presentation.html#evaluation), [the synthetic comparison](presentation.html#veto) or [rollout](presentation.html#rollout). Each step links to its source and identifies the status of the evidence.

Use the arrow keys, Page Up and Page Down, buttons or horizontal swipes to step. Press 1–7 to select a scene, R to replay a transition or Shift+R to restart the scene. The Scenes menu also offers restart. Home and End jump to the first and last steps. Every step has a shareable URL, such as [the packing comparison](presentation.html#veto/2). The presentation never advances by itself and respects reduced motion.

## Document generation whiteboard

[Open the interview](https://newdarwindev.github.io/stc-legal-ai-systems/) or open [index.html](index.html) directly from disk. The whiteboard runs offline with no build, sign-in, service or model API. The opening story follows one synthetic delivery section through three decisions over 2022–23. Its sequence is reconstructed. Select The scan, The fact or The draft, then Explore trace to inspect the corresponding technical beat. The four acts contain 27 manually advanced beats.

| Act | Starting point | Decision |
| --- | --- | --- |
| 01 | [Intake](index.html#doc-intake-1) | Let the caller return before OCR. Replay a page job without duplicating its fact. |
| 02 | [Retrieval](index.html#doc-retrieval-1) | Distinguish the plan for 12 boxes from a receipt for 9. Trace the first lost or contradicted span. |
| 03 | [Draft & review](index.html#doc-draft-1) | Assemble two sections, reject unsupported claims and invalidate a reviewed preview when the receipt changes. |
| 04 | [Release gate](index.html#doc-gate-1) | Hold out cases and veto a faster candidate when one claim lacks support. |

Dashed blue arrows carry commands. Solid green arrows follow the artifacts. The amber arrow labels the handoff under discussion. A paper record shows the synthetic result. The diagram is a reconstruction. **E** separates owner reports from the proposed behavior and links to the reviewed sources. The board simulates generation and export locally with examples. It does not process actual case files.

## Controls

| Key | Action |
| --- | --- |
| 6 / 7 / 8 | Open the scan, fact or draft decision and its linked beat |
| S / D / Q / E | Toggle Story, Diagram, Q&A or Evidence independently |
| 1 / 0 | Read Story alone or restore Diagram and Q&A |
| ← / → or Page Up / Down | Move one beat. Buttons and horizontal swipes work too |
| Home / End | First or last beat |
| R / P | Restart this act or replay the diagram transition |
| F | Cycle diagram depth. Escape returns to architecture |
| 2 / 3 / 4 / 5 | Architecture, contract sequence, failure and recovery, or tuning |
| X | Run or undo the side experiment in Failure or Tuning |
| T | Focus timeline. Arrow keys step, Page keys skip four, Escape returns to the stage |
| ? | Keyboard help |

Tap an act to jump to its first beat. Drag the timeline for a preview. Release to commit one history entry or press Escape to cancel. Layers persist through Back and Forward. Reloading restores the interview layout at the linked beat. Side experiments stay within an act, leave the URL and feedback target alone, and close when you advance the story. Motion follows reduced-motion preferences initially. The Motion button stops running effects. The **•••** menu includes a diagram transcript.

For the budget exercise, open [the packing decision](index.html#doc-retrieval-4) and press **5**, then **X**. The synthetic 2,048-token total stays fixed. Changing output reserve from 768 to 512 frees enough room for the 720-token receipt block. This is an application budget. No provider limit is assumed.

## Sources and compatibility

- [Read the retrospective](retrospective.html) · Stefan Novak on building STC Legal AI in 2022–23
- [Written companion](companion.html) with paragraph permalinks and [review instructions](feedback/README.md)
- [Reviewed public PDFs V4–V12](archive/index.html), [version catalog](archive/timeline.json) and [edited notes](archive/owner-comments.json)
- [Previous 32-step whiteboard](legacy.html) and [its source map](RETROSPECTIVE.md)
- [Feedback instructions](feedback/README.md) and [reviewed comment index](feedback/comments.json)

The December 2022 baseline uses completion-style text and application checks. The [December embedding announcement](https://openai.com/index/new-and-improved-embedding-model/) supplies a possible comparison. The [GPT-3.5 Turbo API](https://openai.com/index/introducing-chatgpt-and-whisper-apis/) and [GPT-4](https://openai.com/index/gpt-4-research/) appear as March 2023 options. Release dates do not establish adoption. All topology, model inputs, performance figures and test outcomes here are illustrative.

Published links such as [#s05-3](index.html#s05-3) redirect to the same step on the pinned previous board. Original v1 feedback anchors remain unchanged. New act and transition IDs live under the document key in [anchors.json](anchors.json). Feedback previews and downloads stay local. The optional GitHub link supplies only a filename and requires a separate manual submission.

## Offline checks

Run from the repository root. The browser suites use an existing Node-resolvable installation of `playwright-core` and Chromium. Set `CHROME` to an installed Chromium executable if needed. Use `CHROME_SINGLE_PROCESS=1` for constrained headless environments.

```sh
node scripts/test_presentation.cjs
node scripts/test_retrospective.cjs
node scripts/test_companion.cjs
node scripts/test_production.cjs
node scripts/test_board.cjs
node scripts/test_browser.cjs
node scripts/test_deck.cjs
python3 -B scripts/test_feedback.py
python3 -B scripts/collect_feedback.py --check
```

The new suite opens the actual file entrypoint, checks 320, 390 and 1366 pixel widths, follows the old fragments and inspects local JSON downloads. The old browser and in-memory suites target the unchanged legacy board. No test follows the public editor link.
