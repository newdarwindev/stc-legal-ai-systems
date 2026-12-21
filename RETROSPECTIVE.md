# Reading the previous architecture retrospective

This source map accompanies the [pinned 32-step whiteboard](legacy.html). The [document generation whiteboard](index.html) has its own evidence layer and [offline checks](README.md#offline-checks).

The [review notes](archive/owner-comments.json) explain why the EC2 boxes, retrieval decisions and evaluation belong together. The [catalog](archive/timeline.json) describes edits to the talk. Revision order tells us nothing about deployment order. Links below use one-based pages in the reviewed public PDFs.

V8 omits its original opening. The owner recollection on [public page 11](archive/v8-public.pdf#page=11) is printed as page 12. Slides 05 and 07 pair the odd and even pages of [V8’s fictional year](archive/v8-public.pdf#page=1), grouping months 0 and 3 in the first step. The time labels apply only to those V8 examples.

[V4 p. 1](archive/v4-public.pdf#page=1) reports sole engineering ownership of the pipeline. The owner reports daily production use by the end of 2023. The 2022 starting point is reconstructed. Model announcements give no adoption dates. See [V4 p. 8](archive/v4-public.pdf#page=8) and [V12 p. 1](archive/v12-public.pdf#page=1). The diagrams follow a page through the system. The arrows are reconstructed, including connections between reported services. The ALB, zone placement and retry protocol are proposals.

| Slide | What the evidence supports | Decision explored in the walkthrough |
| --- | --- | --- |
| 01 | [V4 p. 10](archive/v4-public.pdf#page=10) reports PaddleOCR. [V12 p. 2](archive/v12-public.pdf#page=2) reconstructs the page reference. | Let a reviewer inspect a page while the rest of the case is pending. |
| 02 | [V4 p. 10](archive/v4-public.pdf#page=10) identifies EC2, Compose, S3, PostgreSQL, Redis and Celery. | Separate the original, job state and delivery path. [V5 p. 2](archive/v5-public.pdf#page=2) and [V6 p. 1](archive/v6-public.pdf#page=1) distinguish bounded workers from the job protocol. [V7 p. 11](archive/v7-public.pdf#page=11) supports tiered routing and token accounting. Worker placement and savings are unknown. |
| 03 | [V9 p. 11](archive/v9-public.pdf#page=11) and [V12 p. 4](archive/v12-public.pdf#page=4) model capacity options. | Consider replicas for slow status requests. Check provider headroom before adding workers. |
| 04 | [V4 p. 7](archive/v4-public.pdf#page=7) reports duplicate and ordering problems. [V10 p. 6](archive/v10-public.pdf#page=6) illustrates a pre-commit crash. | After [commit before acknowledgement](archive/v12-public.pdf#page=3), compare child loss with whole-worker loss. The synthetic prefork example assumes late ACK and varies [Celery’s child-loss setting](https://docs.celeryq.dev/en/stable/userguide/configuration.html#task-reject-on-worker-lost). Historical flags are unknown. |
| 05 | [V4 p. 5](archive/v4-public.pdf#page=5) describes facts and [V4 p. 10](archive/v4-public.pdf#page=10) reports semantic search. | Use the [synthetic receipt](archive/v12-public.pdf#page=8) to test [selective reranking](archive/v12-public.pdf#page=9) and [context size](archive/v12-public.pdf#page=12). |
| 06 | [V12 p. 6](archive/v12-public.pdf#page=6) models a correction. | Invalidate dependent answers and require fresh review. |
| 07 | [V10 p. 26](archive/v10-public.pdf#page=26) compares alternatives. [V12 p. 10](archive/v12-public.pdf#page=10) proposes evaluation criteria. | Keep V10’s counts separate from the [V11 timeout simulation](archive/v11-public.pdf#page=30) and [V8’s release veto](archive/v8-public.pdf#page=10). |
| 08 | [V12 p. 11](archive/v12-public.pdf#page=11) proposes vector storage alternatives. | Compare approximate indexing against scoped exact retrieval before taking on a separate service. |

### Reading the synthetic examples

The 12 planned and 9 received boxes are invented for this walkthrough. A plan cannot establish delivery. To illustrate the rank swap in [V11 p. 28](archive/v11-public.pdf#page=28), the two scored rows stand for the plan and receipt. The live packing example assigns 720 tokens to B and 520 to A, including citations. With 640 available only A fits. With 1,240 both fit. These are synthetic sizes. In the separate date replay, [V11 p. 33](archive/v11-public.pdf#page=33) leaves 1,168 evidence tokens, enough for 520 and 640. [V11 p. 34](archive/v11-public.pdf#page=34) admits the intervening 720-token section and the answer is withheld.

The model costs, load signals and search thresholds are synthetic decision examples. The 55 ms lexical branch illustrates overlap with dense search. V11 had that branch disabled. The percentile strip shows ranks only.

The fictional months come from V8. V10’s question counts, V11’s timeouts and V12’s latency comparison are independent examples. They provide no chronology of releases or production performance.

## Local checks

Run from the repository root with Node and Python 3.

```sh
node scripts/test_deck.cjs
python3 -B scripts/test_feedback.py
python3 -B scripts/collect_feedback.py --check
```

The Node test runs the local scene renderer and app handlers against an in-memory DOM. It checks a named geometric action and an outcome for each of 32 beats, source links, reverse traversal, key and swipe behavior, motion suppression, and all 64 feedback anchors. It tests both normal history writes and fragment fallback, including JSON previews, downloads and filename-only editor links.

With an existing installation of `playwright-core` resolvable by Node, run `node scripts/test_browser.cjs`. Set `CHROME` to the installed Chrome executable when needed. For local headless environments that require a single Chromium process, set `CHROME_SINGLE_PROCESS=1`. The test opens `legacy.html` offline, reloads all 32 URLs, checks touch controls and native history, and walks all scenes at 320, 390 and 1366 pixels. It checks text bounds, motion cancellation, form handling, download bytes and external requests. It never follows the GitHub link.
