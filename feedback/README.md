# Annotating the presentation

1. Open the [document whiteboard](../index.html) or the [previous presentation](../legacy.html). Go to the relevant act or slide, or navigate through the transition you want to discuss.
2. Open **Feedback**, select the act, slide or last transition, and write a public note. Leave out names, case information, and other private material.
3. Review the JSON, download a copy if useful, and select **Open GitHub editor to paste JSON**. GitHub requires sign-in and may ask you to fork this repository. Create a pull request, not a direct edit to the published branch. The link supplies only the filename. Paste the preview or the contents of the downloaded JSON into the editor.

The document board uses the four doc- act IDs and their 12 directed transitions under the document key in [anchors.json](../anchors.json). For example, doc-draft--doc-gate marks a move from drafting to the release gate. The original s01–s08 IDs and their transitions always refer to the previous presentation. Both boards use the same v1 record shape and the same explicit consent.

Each PR adds one record under `feedback/submissions/`, with consent and an exact anchor from `anchors.json`. The proposal is public once submitted on GitHub. Nothing is transmitted by the viewer before you follow the GitHub link. GitHub shows the submitted record in the PR; closing it does not necessarily erase the public copy.

Maintainers: review the public text and merge through the normal PR path. Before merging, regenerate and include `feedback/comments.json` with `python3 scripts/collect_feedback.py`, then run the same command with `--check`. The index is deterministic; no app credentials or unreviewed auto-publishing are used. The historical owner’s notes are separately stored in `archive/owner-comments.json`. The collector validates shape and anchors, not privacy; human review is still required.

## Paragraph review

Open a permalink such as [the release veto](../companion.html#p-veto-b). Each paragraph has its own **Comment** field. The label on the permalink distinguishes the owner account, reconstruction, proposed design and synthetic example. Act references link to public pages and release announcements. They provide historical context only. The exercise numbers are illustrative.

Confirm public consent and choose **Preview JSON**. Check the exact paragraph ID and text. Download the JSON or copy the preview, sign in through the editor link, paste at the supplied path under `feedback/submissions/`, and propose the file on a branch or fork via pull request. The viewer never writes to GitHub. Editing the note or withdrawing consent discards the local preview links.

The existing `stc-feedback/v1` schema also accepts `"anchor": {"type":"paragraph","id":"p-veto-b"}`. Use the fragment without the leading hash. The collector requires exact membership in the top-level `paragraphs` array, separate from both boards' slide and transition namespaces. Keep the generated index out of the initial reader proposal. After a maintainer approves the content and verifies the target, regenerate and check the index on the reviewed branch as described above. Review the resulting diff before merge.

## Second synchronization after the practical expansion

[notes.js](../notes.js) is the crosswalk for the original 27 beats. Each route maps to the expected board heading followed by one or more `[permanent ID, provenance, prose]` rows. [companion.js](../companion.js) also renders the four account paragraphs from the act data. The initial side experiments are discussed under redelivery, locator, recall, reserve, template, correction, score and freshness.

1. Compare the integrated board with the crosswalk, including new practical examples inside existing beats, drill-downs and side experiments. For every expansion add a dedicated row explaining its artifact, counter or failure and the inference to avoid. Give each meaningful paragraph its own fresh semantic ID such as `p-dispatch-timeout`. Additional experiments without routes belong under the beat that explains them.
2. For inserted or moved beats, update the route keys and headings in board order. Preserve existing paragraph IDs with their original subjects, even if the board numbering changes. Never recycle IDs. Add the new IDs to [anchors.json](../anchors.json) in reading order, leaving all prior anchor values intact.
3. Run the [offline checks](../README.md#offline-checks). The companion test compares live beat routes and titles, rendered paragraph IDs and their catalog. Changes inside an existing beat still require a manual comparison. Open each new fragment and check the prose against the displayed state before review.
