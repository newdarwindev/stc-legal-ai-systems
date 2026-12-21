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

Open http://127.0.0.1:8000/#s05 or open `index.html` directly offline. Left and Right, Page Up and Page Down, the arrow buttons and horizontal swipes move one beat. Shortcuts leave focused controls alone. Reset returns to the current slide’s first step. Home and End jump to the first and last boards. Steps advance manually.

Motion starts off when the system requests reduced motion. The Motion switch stops effects immediately, leaving the complete illustration in place. Use ↻ to replay the current illustration without changing the URL. Each board links to local PDF pages. Expand **Trace & assumptions** below the controls for the text equivalent and implementation details.

Leaving feedback on GitHub requires sign-in and explicit public consent. The presentation itself requires no sign-in, dependencies, app server, or model API.

Each slide has four steps. The month labels on slides 5 and 7 follow V8’s fictional year. A link such as `#s05` opens the first RAG step and `#s05-3` opens the evidence packing decision. Use the numbered buttons to jump, or Home and End to reach either end of the talk. Feedback stays attached to a slide or the last slide-to-slide transition. See the [source map and offline tests](RETROSPECTIVE.md).
