# STC Legal AI: system-design interview portfolio

An animated presentation and an editorial archive about how to explain a 2022–23 document intelligence architecture. The main talk restores the EC2-era architecture explicitly before introducing load balancing, async work, evidence-scoped retrieval, and evaluation. Reported stack, illustrative alternatives, and synthetic test evidence are distinguished in the slides. No client material or private project infrastructure is included.

- [Play the animated interview presentation](https://newdarwindev.github.io/stc-legal-ai-systems/)
- [Browse public V4–V12 presentation copies and notes](https://newdarwindev.github.io/stc-legal-ai-systems/archive/)
- [Version catalog](archive/timeline.json) and [edited owner comments](archive/owner-comments.json)
- [Contribute slide or transition feedback](feedback/README.md) · [reviewed comment index](feedback/comments.json)

The public copies can differ from early private layouts. The archive identifies excerpted or reconstructed editions and dates attribution only by revision. There is no download of the underlying case corpus or backend access.

## Run locally

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `index.html` directly offline or use http://127.0.0.1:8000/#s05. The interview starts with Diagram and Q&A. Use the keys below or tap the matching buttons. Each layer changes independently. The selection stays with you through steps, chapter jumps, reset and browser history. Reloading restores the interview view at the current hash.

| Key | Action |
| --- | --- |
| S | Story, a first-person walkthrough with a source label for each beat |
| D | Diagram, the animated trace of the current decision |
| Q | Interview question and short answer |
| E | Evidence, assumptions, detailed reasoning and local PDF pages |
| 1 | Show Story alone. The Solo button appears when Story shares the stage |
| T | Focus the 32-step timeline. Arrow keys seek, Page Up / Down skips four steps, Escape returns to the stage |
| F | Cycle through three details in the current diagram. Escape restores the full view |
| 0 | Restore Diagram and Q&A at this step |
| ? | Open or close help. Escape also closes it |
| ← / → or Page Up / Page Down | Move one step. Buttons and horizontal swipes work too |
| Home / End | Jump to the first or last step |
| R | Reset to the first step of this chapter |
| P or ↻ | Replay the visible diagram when motion is on |

Drag the timeline to inspect a step. Release to make one history entry or press Escape to cancel. Tap a chapter name to jump to its first step. The three labels under the diagram focus a detail and show its supporting field. With Evidence open, the matching row is highlighted. Tap the same label to return to the full diagram.

The opening view and scrub previews show the completed trace. With motion enabled, stepping runs the trace and **P** plays it again from the beginning. Turning everything off leaves the title, navigation and a restore button. Steps advance manually. Shortcuts leave text entry and feedback alone. Navigation keys leave focused buttons and links alone. Motion starts off with reduced motion and the Motion switch cancels effects immediately. Expand **Diagram transcript** below the controls for the text equivalent.

The intended rehearsal split is roughly 70% systems and 30% RAG evaluation and tuning. Follow page 42 through intake, dispatch, capacity and recovery, then test retrieval, edits, answer quality and index choices. Evidence distinguishes the owner’s account from design proposals and synthetic tests.

Leaving feedback on GitHub requires sign-in and explicit public consent. The presentation itself requires no sign-in, dependencies, app server, or model API.

Each slide has four steps. The month labels on slides 5 and 7 follow V8’s fictional year. A link such as `#s05` opens the first RAG step and `#s05-3` opens the evidence packing decision. Use the chapter buttons to jump, or Home and End to reach either end of the talk. Feedback stays attached to a slide or the last slide-to-slide transition. See the [source map and offline tests](RETROSPECTIVE.md).
