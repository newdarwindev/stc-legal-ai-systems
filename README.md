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

Open http://127.0.0.1:8000/ and press the arrow keys to advance or go back. The timeline picker jumps to a slide; the viewer honors reduced-motion preferences. Leaving feedback on GitHub requires sign-in and explicit public consent. The presentation itself requires no sign-in, dependencies, app server, or model API.
