# Reading the architecture retrospective

The [review notes](archive/owner-comments.json) explain why the EC2 boxes, retrieval decisions and evaluation belong together. The [catalog](archive/timeline.json) describes edits to the talk. Revision order tells us nothing about deployment order. Links below use one-based pages in the reviewed public PDFs.

V8 omits its original opening. The owner recollection on [public page 11](archive/v8-public.pdf#page=11) is printed as page 12. Slides 05 and 07 pair the odd and even pages of [V8’s fictional year](archive/v8-public.pdf#page=1), grouping months 0 and 3 in the first step. The time labels apply only to those V8 examples.

The owner reports daily production use by the end of 2023. The 2022 starting point is reconstructed. Model announcements give no adoption dates. See [V4 p. 8](archive/v4-public.pdf#page=8) and [V12 p. 1](archive/v12-public.pdf#page=1). The diagram sequence follows one page through the system. Each step highlights the component under discussion. An arrow represents a proposed relationship, even between reported services.

| Slide | What the evidence supports | Decision explored in the walkthrough |
| --- | --- | --- |
| 01 | [V4 p. 10](archive/v4-public.pdf#page=10) reports PaddleOCR. [V12 p. 2](archive/v12-public.pdf#page=2) reconstructs the page reference. | Let a reviewer inspect a page while the rest of the case is pending. |
| 02 | [V4 p. 10](archive/v4-public.pdf#page=10) identifies EC2, Compose, S3, PostgreSQL, Redis and Celery. | Separate the original, job state and delivery path. [V5 p. 2](archive/v5-public.pdf#page=2) and [V6 p. 1](archive/v6-public.pdf#page=1) distinguish bounded workers from the job protocol. [V7 p. 11](archive/v7-public.pdf#page=11) supports tiered routing and token accounting. Worker placement and savings are unknown. |
| 03 | [V9 p. 11](archive/v9-public.pdf#page=11) and [V12 p. 4](archive/v12-public.pdf#page=4) model capacity options. | Consider replicas for slow status requests. Check provider headroom before adding workers. |
| 04 | [V4 p. 7](archive/v4-public.pdf#page=7) reports duplicate and ordering problems. [V10 p. 6](archive/v10-public.pdf#page=6) illustrates a pre-commit crash. | Compare early acknowledgement with [commit before acknowledgement](archive/v12-public.pdf#page=3). The crash and recovery sequence is synthetic. |
| 05 | [V4 p. 5](archive/v4-public.pdf#page=5) describes facts and [V4 p. 10](archive/v4-public.pdf#page=10) reports semantic search. | Use the [synthetic receipt](archive/v12-public.pdf#page=8) to test [selective reranking](archive/v12-public.pdf#page=9) and [context size](archive/v12-public.pdf#page=12). |
| 06 | [V12 p. 6](archive/v12-public.pdf#page=6) models a correction. | Invalidate dependent answers and require fresh review. |
| 07 | [V10 p. 26](archive/v10-public.pdf#page=26) compares alternatives. [V12 p. 10](archive/v12-public.pdf#page=10) proposes evaluation criteria. | Keep V10’s counts separate from the [V11 timeout simulation](archive/v11-public.pdf#page=30) and [V8’s release veto](archive/v8-public.pdf#page=10). |
| 08 | [V12 p. 11](archive/v12-public.pdf#page=11) proposes vector storage alternatives. | Compare approximate indexing against scoped exact retrieval before taking on a separate service. |

## Local checks

Run from the repository root with Node and Python 3.

```sh
node scripts/test_deck.cjs
python3 -B scripts/test_feedback.py
python3 -B scripts/collect_feedback.py --check
```

The Node test uses an in-memory DOM. It exercises 32 frames and all 64 feedback anchors both with history writes and with a simulated rejection that forces fragment navigation. It checks compact component text against the SVG, page ranges, motion rules, feedback JSON and the complete editor URL. It cannot verify layout, native history events or assistive technology behavior.

For a real browser, use an existing installation of playwright-core resolvable by Node and run `node scripts/test_browser.cjs`. Set `CHROME` to an existing Chromium executable if the default binary is unavailable. The test opens the local file offline and checks 320-pixel touch navigation, browser history, computed transitions, consent, download contents and external requests. It never follows the GitHub link.


### Browser acceptance

Both Astra passes completed locally. Their nested execution environment could not start Chrome. A separate run in the installed browser passed the responsive and navigation test, including the legacy `#s05` link, touch and keyboard controls, browser history, reduced motion, filename-only submission links, and exact JSON download. No external requests were made. Authentication and posting a public feedback PR are not part of this test.
